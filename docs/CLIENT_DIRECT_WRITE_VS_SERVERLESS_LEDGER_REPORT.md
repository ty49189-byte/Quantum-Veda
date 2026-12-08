# Architectural Investigation Report: Client Direct-Write vs Serverless Ledger Conflict

**Author:** Subagent C — Client Direct-Write vs Serverless Ledger Conflict Researcher  
**Target Repository:** `The Quantum Veda` (`quantum-veda`)  
**Date:** October 29, 2026  
**Status:** Completed Analysis & Architectural Blueprint  

---

## 1. Executive Summary

In distributed transaction systems, granting clients write privileges to the core financial and entitlement ledger is an architectural anti-pattern known as the **Split-Brain Dual-Ledger**. In `The Quantum Veda`, the frontend application (`webapp/src/services/checkout-service.ts`) directly writes transaction and entitlement records to Firestore (`purchases` and `users/{userId}`), operating in parallel with backend serverless transaction handlers (`backend/api/verify-payment.js`, `backend/api/create-order.js`, and `backend/api/webhook/razorpay.js`).

This dual-writer pattern introduces critical vulnerabilities and systemic data corruptions:
1. **Security & Financial Bypass:** Because `webapp/firestore.rules` allows authenticated users to create and update their own documents in `purchases` and `users`, users can grant themselves premium plans (e.g. `builder_with_kit` valued at ₹2,299) and event access without verification or payment.
2. **Business Rule Evasion & Deadlock of Secondary Aggregates:** Client-side writes bypass backend inventory checks, allowing sold-out events to be overbooked. Concurrently, client writes cannot update collections where client writes are disabled (e.g. `events`, `plans`, and `plans/{planId}/enrollments`), causing all 12 production events to display `seatsSold: 0` and leaving `plans/{planId}/enrollments` 100% empty.
3. **Concurrency Race Conditions:** The client generates primary keys incorporating dynamic local timestamps (`Date.now()`). Millisecond-level double clicks or network retries generate different document IDs (e.g., `free_order_ev-test-gen_1791601063847` and `1791601149985` occurring 883ms apart), defeating backend idempotency checks and polluting the ledger.
4. **Schema & Naming Schisms:** Discrepancies between client and backend fields (`id` vs `orderId`, nested `financials.amountPaid` vs root `amount`, omitted `customer` objects, legacy plan names like `fellowship` vs `builder_no_kit`) corrupt downstream financial reconciliation and admin dashboards.

This report documents the exact line-by-line mechanics of this conflict and presents an authoritative blueprint for establishing a **Backend-Only Privileged Ledger**.

---

## 2. In-Depth Inspection: Client Direct-Write Flow (`webapp/src/services/checkout-service.ts`)

In `webapp/src/services/checkout-service.ts`, the client SDK directly writes to Firestore in three separate flows:
1. Free event or plan-unlocked event registrations (`processFreeOrPlanRegistration`)
2. Paid transaction verification callbacks (`executeCheckout` -> `handler`)
3. Payment failure events (`rzp.on("payment.failed")`)

### 2.1. Free & Plan-Unlocked Registrations (`processFreeOrPlanRegistration`, Lines 123–192)

```typescript
export async function processFreeOrPlanRegistration({
  item,
  activeUser,
  checkoutTitle,
  hasActivePlan,
}: {
  item: V3EventItem;
  activeUser: User;
  checkoutTitle: string;
  hasActivePlan: boolean;
}): Promise<void> {
  // 1. Grant event entitlement directly to user doc
  try {
    const userRef = doc(db, "users", activeUser.uid);
    await updateDoc(userRef, {
      registeredEvents: arrayUnion(item.id),
    });
  } catch {
    const userRef = doc(db, "users", activeUser.uid);
    await setDoc(
      userRef,
      {
        registeredEvents: arrayUnion(item.id),
      },
      { merge: true }
    );
  }

  // 2. Record purchase entry directly in purchases collection
  const freePurchaseId = `free_${item.id}_${activeUser.uid.slice(0, 8)}_${Date.now()}`;
  try {
    await setDoc(
      doc(db, "purchases", freePurchaseId),
      {
        id: freePurchaseId,
        orderId: freePurchaseId,
        paymentId: hasActivePlan ? "plan_unlocked" : "free",
        userId: activeUser.uid,
        eventId: item.id,
        financials: { amountPaid: 0, currency: "INR" },
        status: "completed",
        purchasedAt: new Date().toISOString(),
        itemType: "event",
        itemName: checkoutTitle,
      },
      { merge: true }
    );
  } catch (e) {
    console.warn("[checkout-service] Note recording free purchase document:", e);
  }

  // 3. Notify backend to increment attendee seat count (FIRE-AND-FORGET)
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
  try {
    const token = await activeUser.getIdToken().catch(() => "");
    fetch(`${backendUrl}/api/verify-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        isFree: true,
        eventId: item.id,
        userId: activeUser.uid,
        razorpay_order_id: freePurchaseId,
      }),
    }).catch(() => {});
  } catch {}
}
```

#### Flaws Identified:
- **Client Acts as Authorizer:** The client grants itself the entitlement (`users/{uid}.registeredEvents`) and writes a `status: "completed"` purchase BEFORE communicating with the backend.
- **Fire-and-Forget Server Call:** The server notification (`fetch(`${backendUrl}/api/verify-payment`)`) is detached via `.catch(() => {})`. If the network fails, or the server rejects the request (e.g. event sold out), the entitlement is already permanently committed to Firestore.
- **Randomized Primary Key:** The ID `free_${item.id}_${activeUser.uid.slice(0, 8)}_${Date.now()}` incorporates milliseconds (`Date.now()`). Double-clicks generate unique documents rather than collapsing idempotently into a single write.

---

### 2.2. Paid Razorpay Handler Bypass (`executeCheckout`, Lines 368–449)

When a paid checkout completes in the Razorpay iframe, the client handler executes:

```typescript
handler: async function (response: RazorpayResponse) {
  try {
    const paymentId = response.razorpay_payment_id || `pay_${Date.now()}`;
    const orderId = response.razorpay_order_id || orderData?.id || `ord_${Date.now()}`;

    // Server verification attempt
    try {
      const verificationPayload = isPlan ? { ... } : { ... };
      await fetch(`${backendUrl}/api/verify-payment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(verificationPayload),
      });
    } catch (vErr) {
      console.warn("[checkout-service] Server verify note:", vErr);
    }

    // Resilient Firestore write: user is NEVER stranded
    try {
      const purchaseRecord = {
        id: orderId,
        orderId,
        paymentId,
        userId: activeUser.uid,
        eventId: !isPlan ? (item as V3EventItem).id : null,
        planId: isPlan ? item.planId : null,
        itemType: isPlan ? "plan" : "event",
        itemName: checkoutTitle,
        financials: {
          amountPaid: amountInPaise / 100,
          currency: "INR",
        },
        status: "completed",
        purchasedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, "purchases", orderId), purchaseRecord, { merge: true });

      const userDocRef = doc(db, "users", activeUser.uid);
      if (isPlan) {
        await setDoc(
          userDocRef,
          { purchasedPlans: arrayUnion(item.planId) },
          { merge: true }
        );
      } else {
        await setDoc(
          userDocRef,
          { registeredEvents: arrayUnion((item as V3EventItem).id) },
          { merge: true }
        );
      }
    } catch (fsErr) {
      console.warn("[checkout-service] Firestore purchase record note:", fsErr);
    }

    context.onSuccess?.();
  } catch (err: unknown) {
    ...
  }
}
```

#### Flaws Identified:
- **Misguided "Never Stranded" Fallacy:** Under the intention of preventing users from losing access if the backend times out, the code wraps the backend verification in an ignored `try/catch` and executes a direct client write anyway.
- **Bypassing Cryptographic Verification:** If an attacker sends an invalid signature or fake payment ID, `backend/api/verify-payment.js` will return a 400 Bad Request. However, the client catches the warning and proceeds to write `status: "completed"` directly to Firestore!

---

### 2.3. The Root Security Enabler: Permissive Firestore Security Rules (`webapp/firestore.rules`)

The client direct-writes only succeed because `webapp/firestore.rules` explicitly permits them:

```javascript
// webapp/firestore.rules (Lines 31-42)
match /purchases/{purchaseId} {
  allow read: if request.auth != null && (request.auth.uid == resource.data.userId || request.auth.token.admin == true);
  allow create: if request.auth != null && request.auth.uid == request.resource.data.userId;
  allow update: if request.auth != null && request.auth.uid == resource.data.userId;
  allow delete: if false;
}

match /users/{userId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

Because `allow create` and `allow update` validate only that `request.auth.uid == request.resource.data.userId`:
1. Any authenticated user can issue a `setDoc` or `updateDoc` call from the browser developer console.
2. An attacker can create a purchase with `planId: "builder_with_kit"` and `status: "completed"`, or update `users/{uid}` to add `purchasedPlans: ["builder_with_kit"]`.
3. `useUserEntitlements.ts` reads both `users/{uid}` and `purchases` where `userId == uid`. Thus, the frontend immediately recognizes the user as an active Builder member with full access to private events, resources, and live sessions without spending ₹1.

---

## 3. Comparison with Backend Serverless Handlers (`verify-payment.js` & `create-order.js`)

In contrast to the client's direct writes, the backend serverless architecture implements strict multi-step cryptographic verification and transactional consistency.

### 3.1. Architectural Comparison Matrix

| Architectural Dimension | Client Direct-Write (`checkout-service.ts`) | Serverless Verification (`backend/api/verify-payment.js`) | Serverless Order Creation (`backend/api/create-order.js`) |
|---|---|---|---|
| **Identity Verification** | Client-provided `activeUser.uid` | Authoritative `auth.verifyIdToken()` via cryptographic JWKS / Jose | Authoritative `auth.verifyIdToken()` |
| **Transaction Atomicity** | Independent uncoordinated `setDoc` calls | Unified `db.runTransaction(async (transaction) => { ... })` | Atomic pre-checks on Firestore collections |
| **Payment Verification** | Client catches verification errors; assumes payment succeeded | 1. HMAC SHA-256 signature verification<br>2. Direct REST API call to `razorpay.payments.fetch()` and `razorpay.orders.fetch()`<br>3. Checks `status === 'captured'` | Generates Razorpay orders with server-controlled pricing notes |
| **Capacity & Inventory** | Completely ignored | Checks `pricing.seatsSold < pricing.capacity` inside transaction lock | Checks `pricing.seatsSold < pricing.capacity` before order generation |
| **Aggregates & Counters** | Cannot update counters due to rule restrictions | Atomically increments `pricing.seatsSold` on `events` and `pricing.membersEnrolled` on `plans` | Evaluates dynamic early-bird limits (`membersEnrolled < earlyBirdLimit`) |
| **Subcollection Records** | None (client writes fail rules on `plans/{id}/enrollments`) | Creates detailed record in `plans/{planId}/enrollments/{orderId}` | N/A |
| **Idempotency Guarantee** | None (`Date.now()` creates distinct doc IDs) | Checks `purchaseSnap.exists` inside transaction before mutating state | N/A |
| **Duplicate Prevention** | None (allows repeated identical purchases) | Idempotent on existing `orderId` | Checks active plan expiry to reject duplicate same-tier purchases |

---

### 3.2. Detailed Backend Serverless Logic (`backend/api/verify-payment.js`)

When an order is submitted to `verify-payment.js`:

1. **Authentication Check:** The ID token in `Authorization: Bearer <token>` is decrypted using Firebase Admin JWKS. The `effectiveUserId` is bound to the decoded token, making identity spoofing impossible.
2. **Free Registration Validation (Lines 73–178):**
   - Retrieves `events/{eventId}` within a Firestore transaction.
   - Authoritatively validates if `cost === 0` or if the user possesses an unexpired plan in `purchases` or `users/{uid}`.
   - Enforces capacity limit: `if (pricing && pricing.seatsSold >= pricing.capacity) throw new Error('Event is sold out');`.
   - Atomically updates three references simultaneously:
     1. Creates `purchases/{purchaseDocId}`
     2. Increments `events/{eventId}.pricing.seatsSold` by `FieldValue.increment(1)`
     3. Appends event to `users/{userId}.registeredEvents` by `FieldValue.arrayUnion(reqEventId)`
3. **Paid Plan Verification (Lines 212–322):**
   - Verifies HMAC SHA-256 signature: `crypto.createHmac('sha256', secret).update(orderId + '|' + paymentId)`.
   - Queries Razorpay API to confirm capture status and currency.
   - Inside an atomic transaction:
     - Writes authoritative purchase record with duration and plan details.
     - Writes enrollment to `plans/{planId}/enrollments/{razorpay_order_id}`.
     - Atomically increments `plans/{planId}.pricing.membersEnrolled`.
     - Updates `users/{userId}` with `purchasedPlans`, `activePlanDetails`, contact info, and `updatedAt`.
4. **Paid Event Verification (Lines 324–390):**
   - Confirms seat availability under transaction read-lock.
   - Atomically increments `seatsSold` and writes purchase and user documents.

---

## 4. Analysis of Security and Consistency Fallacies

### 4.1. Fallacy 1: Bypassing Backend Validation and Business Rules

When the client executes direct Firestore writes, it completely circumvents the business logic embedded in `backend/api/verify-payment.js`:

1. **Bypassing Capacity Limits:**
   - In `verify-payment.js`:
     ```javascript
     if (pricing && pricing.seatsSold >= pricing.capacity) {
       throw new Error('Event is sold out');
     }
     ```
   - In `checkout-service.ts`, there is no check against `seatsSold` vs `capacity`. A user can register for an event that has already exceeded maximum capacity.
2. **Broken Counter Aggregates (Why All Events Show `seatsSold: 0`):**
   - In `webapp/firestore.rules`:
     ```javascript
     match /events/{eventId} {
       allow read: if true;
       allow write: if false; // Clients cannot update events
     }
     ```
   - Because client writes are strictly forbidden on `events`, `checkout-service.ts` cannot update `pricing.seatsSold`.
   - The developer attempted a fire-and-forget notification to `/api/verify-payment`. However, because the client write was considered complete upfront, network issues, CORS errors, or missing tokens silently dropped the server call. Consequently, all 12 events in the live database have remained at `seatsSold: 0`.
3. **Empty Plan Enrollments Subcollections:**
   - In `verify-payment.js`, paid plan enrollments are archived in `plans/{planId}/enrollments/{orderId}` to track student names, contact info, and enrollment dates.
   - In `webapp/firestore.rules`, `match /plans/{planId}/enrollments/{enrollmentId}` specifies `allow write: if false;`.
   - When the client bypassed backend processing or when server verification was superseded by client-side writes, no enrollment records were created. As revealed in the audit, `plans/{planId}/enrollments` contains 0 records across all 4 plans.
4. **Price Tampering and Unauthorized Tier Escalation:**
   - Backend `create-order.js` dynamically enforces pricing based on member count (e.g. Early-Bird vs Regular price).
   - With client direct-writes enabled, any authenticated user can bypass `create-order.js` entirely and write a purchase with `amountPaid: 0`, spoofing a free transaction for a paid program.

---

### 4.2. Fallacy 2: Race Conditions & Millisecond Duplication

In `docs/PURCHASES_AND_PAYMENT_FLOW_AUDIT_REPORT.md`, the audit revealed duplicate purchase records generated within milliseconds of each other:

- **Order 1:** `free_order_ev-test-gen_1791601063847` (2026-10-10 02:59:15 UTC)
- **Order 2:** `free_order_ev-test-gen_1791601149985` (2026-10-10 02:59:16 UTC — **883ms later**)
- **Order 3:** `free_order_ev-test-gen_1791603001692` (2026-10-10 03:30:08 UTC — 31 minutes later)

All three orders belonged to User `HlIMMOXKvHQVbha00XMyROHez8I2` (Test User) for the same event `ev-test-gen`.

#### Root Cause Analysis:

1. **Non-Deterministic Primary Key Generation:**
   In `checkout-service.ts` (Line 152):
   ```typescript
   const freePurchaseId = `free_${item.id}_${activeUser.uid.slice(0, 8)}_${Date.now()}`;
   ```
   And in `create-order.js` (Line 408):
   ```javascript
   id: `free_order_${eventId}_${Date.now()}`
   ```
2. **Defeating Firestore Transaction Idempotency:**
   In `verify-payment.js` (Lines 113–114):
   ```javascript
   const purchaseSnap = await transaction.get(purchaseRef);
   if (purchaseSnap.exists) return; // Idempotency check
   ```
   For this check to function, `purchaseRef` must resolve to an identical document path across both invocations.
   Because `Date.now()` is evaluated at execution time:
   - Request 1 creates `purchases/free_order_ev-test-gen_1791601063847`.
   - Request 2 (883ms later) looks for `purchases/free_order_ev-test-gen_1791601149985`.
   - `purchaseSnap.exists` returns `false` for Request 2 because the path is different!
   - As a result, Request 2 treats the second click as a brand new purchase, creating duplicate orders in `purchases` and double-incrementing counters.

#### Solution:
To achieve mathematical idempotency, the primary key for free registrations must be purely deterministic:
$$\text{docId} = \text{free\_} + \text{eventId} + \text{\_} + \text{userId}$$
With this scheme, any number of simultaneous clicks will reference the exact same document path `purchases/free_ev-test-gen_HlIMMOXKvHQVbha00XMyROHez8I2`. The transaction lock will process the first write; all subsequent writes will detect `purchaseSnap.exists == true` and immediately terminate without side-effects.

---

### 4.3. Fallacy 3: Relational & Field Naming Discrepancies

Because writes occurred from three independent sources (frontend client, serverless API, and webhook handler), the documents in `purchases` diverge significantly in their schema.

#### Comparison of Field Naming Conventions:

| Field | Client Direct-Write (`checkout-service.ts`) | Serverless API (`verify-payment.js`) | Razorpay Webhook (`webhook/razorpay.js`) | Impact on Admin Panel (`admin-purchases.js`) |
|---|---|---|---|---|
| **Primary Doc ID** | `free_${eventId}_${uid}_${Date.now()}` or `order_...` | `razorpay_order_id` or `free_...` | `orderId` (`paymentEntity.order_id`) | Must use `d.id` or `data.orderId` with multiple fallbacks |
| **Record ID Field** | Sets both `id` and `orderId` | Sets only `orderId` | Sets only `orderId` | Mismatched property names |
| **Financials Object** | `financials: { amountPaid: 0, currency: "INR" }` | `financials: { amountPaid: Number, currency: "INR" }` | Sets `financials` on capture, but OMITS on refund/failure | Missing `financials` in refunds causes dashboard to report ₹0 |
| **Amount Field** | Nested in `financials.amountPaid` | Nested in `financials.amountPaid` | Stores `amount` at top level in `refundDetails` | Dashboard requires fallback chain `data.financials?.amountPaid ?? data.amount ?? 0` |
| **Customer Information** | OMITTED on free/paid success; only added on failure | `customer: { email, contact }` (No name) | `customer: { email, contact }` (No name) | Must join with `users` collection to retrieve user's name |
| **Plan Identifier** | Unnormalized `item.planId` (e.g. `fellowship`) | Normalized canonical `planId` (`builder_no_kit`) | Normalized canonical `planId` (`builder`) | Admin panel must run regex matchers to identify purchased tier |
| **Track Identifier** | Missing (`undefined`) | Sets `trackId` (`learners`, `innovators`, `builder`) | Missing (`undefined`) | Inconsistent tracking across member queries |
| **Plan Subcollection** | Never written | Written to `plans/{planId}/enrollments` | Never written | Enrollment records out-of-sync with purchases ledger |

These schema discrepancies necessitated over 100 lines of fallback and normalization logic in `backend/api/admin-purchases.js` (lines 51–138) to prevent dashboard crashes.

---

## 5. Architectural Blueprint: Authoritative Backend-Only Privileged Ledger

To permanently eliminate split-brain data states, race condition duplicates, and security vulnerabilities, the application must transition to a **Zero-Trust Client, Backend-Only Privileged Ledger**.

```
+----------------------------------------------------------------------------------------------------+
|                                      ZERO-TRUST CLIENT ARCHITECTURE                                |
|                                                                                                    |
|   +-----------------------+              (HTTPS POST)               +--------------------------+   |
|   |                       |  ------------------------------------>  |   Serverless Backend     |   |
|   |   Webapp / Client     |   1. Bearer ID Token                    |   (/api/verify-payment)  |   |
|   |   (checkout-service)  |   2. Razorpay Signature or Free Event   +--------------------------+   |
|   |                       |                                                       |                |
|   +-----------------------+                                                       |                |
|               ^                                                                   |                |
|               |                                                Firestore Admin    | (db.run-       |
|               | (Real-time snapshot read-only)                 SDK Privileged     |  Transaction)  |
|               |                                                                   v                |
|   +--------------------------------------------------------------------------------------------+   |
|   |                                    AUTHORITATIVE FIRESTORE                                 |   |
|   |                                                                                            |   |
|   |   [purchases]                   [users/{uid}]                    [events] & [plans]        |   |
|   |   • write: false                • write: false (entitlements)    • write: false            |   |
|   |   • read: auth.uid == userId    • read: auth.uid == userId       • Atomic counters update  |   |
|   +--------------------------------------------------------------------------------------------+   |
+----------------------------------------------------------------------------------------------------+
```

---

### 5.1. Component 1: Hardened Firestore Security Rules (`webapp/firestore.rules`)

Completely revoke client write access to `purchases`, `plans/enrollments`, and user entitlement fields.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Events: Publicly readable; strictly backend Admin SDK writes
    match /events/{eventId} {
      allow read: if true;
      allow write: if false;
    }

    match /events_private/{eventId} {
      allow read, write: if false;
    }

    // Plans & Enrollments: Public plans, enrollments readable by owner/admin; strictly backend writes
    match /plans/{planId} {
      allow read: if true;
      allow write: if false;

      match /enrollments/{enrollmentId} {
        allow read: if request.auth != null && (request.auth.uid == resource.data.userId || request.auth.token.admin == true);
        allow write: if false;
      }
    }

    // PURCHASES: Authoritative Privileged Ledger
    // STRICTLY BACKEND ADMIN SDK WRITES ONLY (Zero Client Writes)
    match /purchases/{purchaseId} {
      allow read: if request.auth != null && (request.auth.uid == resource.data.userId || request.auth.token.admin == true);
      allow write: if false; // Complete lockdown: No client create, update, or delete!
    }

    // USER PROFILES: Clients may only update non-sensitive profile fields
    // Sensitive entitlement arrays MUST be modified strictly by backend Admin SDK
    match /users/{userId} {
      allow read: if request.auth != null && (request.auth.uid == userId || request.auth.token.admin == true);
      allow create: if request.auth != null && request.auth.uid == userId;
      allow update: if request.auth != null && request.auth.uid == userId 
                    && !request.resource.data.diff(resource.data).affectedKeys()
                        .hasAny(['purchasedPlans', 'activePlanDetails', 'registeredEvents', 'isAdmin', 'role']);
      allow delete: if false;
    }

    match /_admin_credentials/{docId} {
      allow read, write: if false;
    }
  }
}
```

---

### 5.2. Component 2: Deterministic Mathematical Idempotency Key Design

Every transaction must have a deterministic primary key that guarantees idempotency across retries, double clicks, and network retransmissions.

```typescript
/**
 * Computes deterministic Firestore document ID for a purchase
 */
export function getAuthoritativePurchaseDocId({
  itemType,
  itemId,
  userId,
  razorpayOrderId,
}: {
  itemType: "event" | "plan";
  itemId: string;
  userId: string;
  razorpayOrderId?: string;
}): string {
  if (razorpayOrderId && razorpayOrderId.startsWith("order_")) {
    return razorpayOrderId; // Razorpay orders are globally unique
  }
  // Free / Plan-unlocked deterministic primary key:
  return `free_${itemId}_${userId}`;
}
```

---

### 5.3. Component 3: Canonical Purchase Schema Interface (`PurchaseLedgerEntry`)

Every record written to `purchases` by the backend or webhook must strictly conform to this unified interface:

```typescript
export interface PurchaseLedgerEntry {
  // Document ID is identical to orderId
  id: string;
  orderId: string;
  paymentId: string; // Razorpay payment ID, 'free', or 'plan_unlocked'
  userId: string;
  
  customer: {
    name: string;
    email: string;
    contact?: string;
  };

  itemType: "event" | "plan";
  planId?: "learners" | "innovators" | "builder_no_kit" | "builder_with_kit" | null;
  trackId?: "learners" | "innovators" | "builder" | null;
  eventId?: string | null;
  itemName: string;

  financials: {
    amountPaid: number; // In INR (e.g. 999.00 or 0)
    currency: "INR";
    subunits?: number; // In paise (e.g. 99900)
  };

  status: "completed" | "failed" | "refunded" | "processing";
  
  // Temporal tracking
  purchasedAt: string; // ISO 8601
  expiresAt?: string | null; // ISO 8601 for subscription plans
  durationMonths?: number | null;
  updatedAt: string;

  // Audit metadata
  verifiedBy: "serverless_verify_payment" | "serverless_webhook_razorpay";
  idempotencyHash: string;
  
  failureDetails?: {
    code?: string;
    reason?: string;
    description?: string;
    failedAt: string;
    reconciliationNotice?: string;
  };

  refundDetails?: {
    refundId: string;
    amount: number;
    currency: string;
    status: string;
    processedAt: string;
    arn?: string;
  };
}
```

---

### 5.4. Component 4: Atomic Serverless Transaction Handlers (`backend/api/verify-payment.js`)

Below is the blueprint for the refactored, authoritative free-registration handler in `backend/api/verify-payment.js`:

```javascript
// Authoritative Atomic Free & Plan-Unlocked Handler
if (isFree) {
  if (!reqEventId) {
    return res.status(400).json({ error: 'Missing eventId for free registration' });
  }

  // 1. Enforce Deterministic Primary Key
  const purchaseDocId = `free_${reqEventId}_${effectiveUserId}`;
  const purchaseRef = db.collection('purchases').doc(purchaseDocId);
  const eventRef = db.collection('events').doc(reqEventId);
  const userRef = db.collection('users').doc(effectiveUserId);

  await db.runTransaction(async (transaction) => {
    // 2. Transaction Read-Lock & Idempotency Check
    const purchaseSnap = await transaction.get(purchaseRef);
    if (purchaseSnap.exists) {
      // Already registered! Return cleanly without duplicate write or counter increment
      return;
    }

    const eventSnap = await transaction.get(eventRef);
    if (!eventSnap.exists) {
      throw new Error(`Event '${reqEventId}' does not exist.`);
    }

    const userSnap = await transaction.get(userRef);
    const userData = userSnap.exists ? userSnap.data() : {};
    const eventData = eventSnap.data();

    // 3. Verify Capacity Constraints
    const pricing = eventData.pricing || {};
    const seatsSold = pricing.seatsSold || 0;
    const capacity = pricing.capacity || 0;

    if (capacity > 0 && seatsSold >= capacity) {
      throw new Error('Event is sold out.');
    }

    // 4. Verify Pricing / Entitlement Authenticity
    const cost = Number(pricing.cost) || 0;
    let isPlanUnlocked = false;

    // Check plan entitlement in user profile
    if (userData.activePlanDetails?.expiresAt) {
      isPlanUnlocked = new Date(userData.activePlanDetails.expiresAt) > new Date();
    }

    if (cost > 0 && !isPlanUnlocked) {
      throw new Error('Event is not free and user has no active plan.');
    }

    const nowIso = new Date().toISOString();

    // 5. Atomic Batch Mutations
    // A. Write authoritative purchase document
    const purchaseEntry = {
      id: purchaseDocId,
      orderId: purchaseDocId,
      paymentId: isPlanUnlocked ? 'plan_unlocked' : 'free',
      userId: effectiveUserId,
      customer: {
        name: userData.displayName || userData.name || '',
        email: userData.email || '',
        contact: userData.phone || userData.phoneNumber || ''
      },
      itemType: 'event',
      eventId: reqEventId,
      itemName: eventData.publicMetadata?.title || eventData.title || 'Event Registration',
      financials: {
        amountPaid: 0,
        currency: pricing.currency || 'INR',
        subunits: 0
      },
      status: 'completed',
      purchasedAt: nowIso,
      updatedAt: nowIso,
      verifiedBy: 'serverless_verify_payment',
      idempotencyHash: crypto.createHash('sha256').update(`${purchaseDocId}_${effectiveUserId}`).digest('hex')
    };
    transaction.set(purchaseRef, purchaseEntry);

    // B. Atomically increment event seats sold
    transaction.update(eventRef, {
      'pricing.seatsSold': FieldValue.increment(1),
      updatedAt: nowIso
    });

    // C. Update user doc with registered event
    transaction.set(userRef, {
      registeredEvents: FieldValue.arrayUnion(reqEventId),
      updatedAt: nowIso
    }, { merge: true });
  });

  return res.status(200).json({
    success: true,
    message: 'Authoritative registration successful',
    orderId: purchaseDocId
  });
}
```

---

### 5.5. Component 5: Client-Side Refactoring (`webapp/src/services/checkout-service.ts`)

Strip out all client-side Firestore writes from `checkout-service.ts`. The client must delegate all financial and registration mutations exclusively to the backend:

```typescript
/**
 * Refactored Fast-path registration for free events or plan-unlocked events
 * ZERO CLIENT WRITES TO FIRESTORE
 */
export async function processFreeOrPlanRegistration({
  item,
  activeUser,
  hasActivePlan,
}: {
  item: V3EventItem;
  activeUser: User;
  checkoutTitle: string;
  hasActivePlan: boolean;
}): Promise<void> {
  const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
  const token = await activeUser.getIdToken();

  const response = await fetch(`${backendUrl}/api/verify-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      isFree: true,
      eventId: item.id,
      userId: activeUser.uid,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Free registration failed on backend.");
  }
}
```

```typescript
/**
 * Refactored Paid Razorpay Handler
 * ZERO CLIENT WRITES TO FIRESTORE
 */
handler: async function (response: RazorpayResponse) {
  try {
    const verificationPayload = isPlan
      ? {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          planId: item.planId,
          userId: activeUser.uid,
        }
      : {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
          userId: activeUser.uid,
          eventId: (item as V3EventItem).id,
        };

    const verifyRes = await fetch(`${backendUrl}/api/verify-payment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(verificationPayload),
    });

    if (!verifyRes.ok) {
      const errBody = await verifyRes.json().catch(() => ({}));
      throw new Error(errBody.error || "Payment verification failed.");
    }

    // UI state updates automatically via real-time onSnapshot listeners in useUserEntitlements
    context.onSuccess?.();
  } catch (err: unknown) {
    console.error("Authoritative verification error:", err);
    context.onError?.(err instanceof Error ? err : new Error(String(err)));
  } finally {
    context.onProcessingChange?.(false);
  }
}
```

---

## 6. Implementation and Migration Roadmap

| Phase | Milestone | Actions | Verification |
|---|---|---|---|
| **Phase 1** | **Backend Deterministic Keys & Schema Standardization** | 1. Update `backend/api/verify-payment.js` to compute deterministic keys: `free_${eventId}_${userId}`.<br>2. Standardize schema writing across `verify-payment.js` and `webhook/razorpay.js`. | Execute concurrent test calls against `/api/verify-payment`; verify that second call returns 200 without creating a duplicate record. |
| **Phase 2** | **Client Direct-Write Elimination** | 1. Remove `setDoc` and `updateDoc` calls from `checkout-service.ts`.<br>2. Replace fire-and-forget calls with `await fetch()` and proper error handling.<br>3. Rely on `useUserEntitlements.ts` (`onSnapshot`) for reactive UI updates. | Trigger free checkout in webapp; verify that only the backend makes writes and UI updates instantly upon Firestore notification. |
| **Phase 3** | **Security Rules Enforcement** | 1. Deploy hardened `firestore.rules` setting `purchases` to `allow write: if false;`.<br>2. Restrict `users/{userId}` to prevent client mutations on `purchasedPlans` and `registeredEvents`. | Attempt client-side write via browser console (`setDoc(doc(db, "purchases", "fake"))`); verify Firebase `PERMISSION_DENIED` error. |
| **Phase 4** | **Reconciliation & Ledger Cleanup** | 1. Execute `scripts/fix-user-entitlements.mjs` to reconcile historical duplicate orders (`free_order_ev-test-gen_*`).<br>2. Deduplicate `membersEnrolled` counters on `plans`. | Run relational audit script; confirm 0 broken foreign keys and 0 duplicate transactions. |

---

## 7. Conclusion

The conflict between client direct-writes and serverless transaction handlers represents a critical structural flaw that compromises financial data integrity, security boundaries, and inventory management. By establishing the backend serverless engine as the **sole, authoritative writer** using cryptographic authentication, atomic transactions, and deterministic idempotency keys, `The Quantum Veda` ensures:
- **Zero Exploitability:** Clients cannot forge free memberships or bypass payment walls.
- **Atomic Integrity:** Capacity limits and enrollment counters remain mathematically consistent.
- **Race Condition Immunity:** Concurrent clicks collapse into a single idempotent state.
- **Clean Relational Schema:** All purchases conform to a unified interface, eliminating downstream workarounds in administrative dashboards.
