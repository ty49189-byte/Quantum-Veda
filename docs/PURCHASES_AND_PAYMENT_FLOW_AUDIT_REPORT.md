# Quantum Veda: Purchases & Payment Flow Comprehensive Audit Report

**Auditor:** Subagent 3 — Purchases & Payment Flow Auditor  
**Date:** October 29, 2026  
**Scope:** Firestore `purchases` collection (16 documents), cross-referenced with `users` (19 documents), `plans` (4 documents), `events` (12 documents), and payment transaction processing code (`webapp`, `backend`, `admin-panel`).

---

## 1. Executive Summary

A comprehensive relational audit was performed across all 16 documents currently residing in the Firestore `purchases` collection. The audit cross-referenced every record against user profiles (`users`), membership tiers (`plans`), and scheduled seminars (`events`).

### Key Findings
1. **Total Purchases Examined:** 16 records
   - **Paid Plan Purchases:** 4 records (`order_TmD9lmQBwmPczw`, `order_Tm3H6tvBzaJGHL`, `order_TlucTdhiS1VLpK`, `order_TluQ3mfZPegwOy`)
   - **Paid Event Purchases:** 1 record (`order_TluMMInanUHd6r`)
   - **Free / Plan-Unlocked Registrations:** 9 records (4 for `ev-test-01`, 5 for `ev-test-gen`)
   - **Test Webhook Artifacts:** 2 records (`order_test_failed_999`, `order_test_processed_888`)
2. **Orphaned Records & Broken Foreign Keys:**
   - **100% of event registrations** (10 of 10 records) point to missing or mismatched event IDs (`ev-test-01`, `ev-test-gen`, and `evt_gaia_revolution_2026` vs `ev-gaia-revolution-webinar-2026`).
   - **50% of paid plan purchases** (2 of 4 records) use the legacy/unseeded key `fellowship` instead of the canonical plan ID `builder_no_kit`.
   - **100% of test webhook orders** (2 of 2 records) have invalid/missing user foreign keys: `order_test_failed_999` references non-existent user `user_test_failed_999`, while `order_test_processed_888` has **no `userId` field at all**.
3. **Data De-synchronization & Concurrency Duplicates:**
   - User `4RQ4XAmQolZgj63UoDnkE6fkImY2` purchased `fellowship` twice within 12 minutes, causing `plans/builder_no_kit.membersEnrolled` to register 2 members when only 1 unique user enrolled.
   - User `HlIMMOXKvHQVbha00XMyROHez8I2` has 3 registrations for `ev-test-gen` (two triggered within 883ms due to missing debounce), yet his `users` document has **no `registeredEvents` field**.
   - User `4RQ4XAmQolZgj63UoDnkE6fkImY2` successfully paid for the Gaia Revolution webinar (`order_TluMMInanUHd6r`), but the event was **never added** to his `registeredEvents` array.
   - All 12 events in the `events` collection show `seatsSold: 0`.
4. **Denomination & Financial Schema Inconsistencies:**
   - All completed paid orders in the live database were executed at ₹1.00 (`amountPaid: 1`) instead of catalog prices (₹39 to ₹1999).
   - In webhook handlers, `payment.failed` dropped the amount entirely (recording ₹0 in admin panel), and `refund.processed` stored `refundDetails.amount` while omitting the standard `financials` object.

---

## 2. Complete Audit Matrix (All 16 Purchases)

| # | Purchase / Order ID | Category | Item Type & ID | User ID & Name | Status | Amount Paid | Date / Timestamp | Anomalies & Relational Findings |
|---|---|---|---|---|---|---|---|---|
| **1** | `free_ev-test-01_4RQ4XAmQ_1791633010542` | Free / Plan Unlocked | Event: `ev-test-01` | `4RQ4XAmQolZgj63UoDnkE6fkImY2`<br>(Aashish Mishra) | `completed` | ₹0 INR<br>(`plan_unlocked`) | 2026-10-10<br>11:50:10 UTC | ⚠️ **Broken FK:** `ev-test-01` does not exist in `events`. User doc has `registeredEvents: ["ev-test-01"]`. |
| **2** | `free_ev-test-01_OL7c0Df8_1791636379648` | Free / Plan Unlocked | Event: `ev-test-01` | `OL7c0Df8WCTNd0EmXQJ8NEUqcxd2`<br>(Viren Kushwaha) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>12:46:19 UTC | ⚠️ **Broken FK:** `ev-test-01` does not exist in `events`. User doc has `registeredEvents: ["ev-test-01"]`. |
| **3** | `free_ev-test-01_Wjgs31W3_1791629199445` | Free / Plan Unlocked | Event: `ev-test-01` | `Wjgs31W3gRUGtc3KbUf37suhGPi1`<br>(Ayush Kumar) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>10:46:39 UTC | ⚠️ **Broken FK:** `ev-test-01` does not exist in `events`. User doc has `registeredEvents: ["ev-test-gen", "ev-test-01"]`. |
| **4** | `free_ev-test-01_r6EnDRyK_1791653612444` | Free / Plan Unlocked | Event: `ev-test-01` | `r6EnDRyKTEO4cFW55ScRd6wNeL22`<br>(Kartiktopwal) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>17:33:32 UTC | ⚠️ **Broken FK:** `ev-test-01` does not exist in `events`. User doc has `registeredEvents: ["ev-test-01"]`. |
| **5** | `free_ev-test-gen_Wjgs31W3_1791626519155` | Free / Plan Unlocked | Event: `ev-test-gen` | `Wjgs31W3gRUGtc3KbUf37suhGPi1`<br>(Ayush Kumar) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>10:01:59 UTC | ⚠️ **Broken FK:** `ev-test-gen` does not exist in `events`. User doc has `registeredEvents: ["ev-test-gen", "ev-test-01"]`. |
| **6** | `free_ev-test-gen_nLN5LFol_1791616171277` | Free / Plan Unlocked | Event: `ev-test-gen` | `nLN5LFolI1P8T0Pzt6RZLgsc2FE3`<br>(Test User) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>07:09:31 UTC | ⚠️ **Broken FK:** `ev-test-gen` does not exist in `events`. User doc has `registeredEvents: ["ev-test-gen"]`. |
| **7** | `free_order_ev-test-gen_1791601063847` | Free / Plan Unlocked | Event: `ev-test-gen` | `HlIMMOXKvHQVbha00XMyROHez8I2`<br>(Test User) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>02:59:15 UTC | ⚠️ **Broken FK & State Out-of-Sync:** `ev-test-gen` does not exist in `events`. User doc has NO `registeredEvents`. Duplicate registration #1. |
| **8** | `free_order_ev-test-gen_1791601149985` | Free / Plan Unlocked | Event: `ev-test-gen` | `HlIMMOXKvHQVbha00XMyROHez8I2`<br>(Test User) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>02:59:16 UTC | ⚠️ **Concurrency Race:** Fired 883ms after #7. Duplicate registration #2. User doc missing `registeredEvents`. Broken FK for `ev-test-gen`. |
| **9** | `free_order_ev-test-gen_1791603001692` | Free / Plan Unlocked | Event: `ev-test-gen` | `HlIMMOXKvHQVbha00XMyROHez8I2`<br>(Test User) | `completed` | ₹0 INR<br>(`free`) | 2026-10-10<br>03:30:08 UTC | ⚠️ **Duplicate Registration #3:** 31 minutes later. User doc missing `registeredEvents`. Broken FK for `ev-test-gen`. |
| **10** | `order_TluMMInanUHd6r` | Paid Event Purchase | Event: `evt_gaia_revolution_2026` | `4RQ4XAmQolZgj63UoDnkE6fkImY2`<br>(Aashish Mishra) | `completed` | ₹1 INR<br>(`pay_TluMchDOWTVRHF`) | 2026-10-09<br>18:27:02 UTC | ⚠️ **ID Mismatch & Out-of-Sync:** `eventId` recorded as `evt_gaia_revolution_2026`, but actual doc ID in `events` is `ev-gaia-revolution-webinar-2026`. User's `registeredEvents` does not contain the event! Nominal test price ₹1. |
| **11** | `order_TluQ3mfZPegwOy` | Paid Plan Purchase | Plan: `fellowship` | `4RQ4XAmQolZgj63UoDnkE6fkImY2`<br>(Aashish Mishra) | `completed` | ₹1 INR<br>(`pay_TluQ7CMPLEqpB1`) | 2026-10-09<br>18:30:15 UTC | ⚠️ **Legacy Plan ID:** `fellowship` does not exist in `plans` (canonical is `builder_no_kit`). Nominal test price ₹1. |
| **12** | `order_TlucTdhiS1VLpK` | Paid Plan Purchase | Plan: `fellowship` | `4RQ4XAmQolZgj63UoDnkE6fkImY2`<br>(Aashish Mishra) | `completed` | ₹1 INR<br>(`pay_Tlud9LXVuqufFa`) | 2026-10-09<br>18:42:30 UTC | ⚠️ **Duplicate Purchase & Legacy ID:** Fired 12 min after #11 for same user and same plan! Incremented `membersEnrolled` on `builder_no_kit` twice. Nominal test price ₹1. |
| **13** | `order_Tm3H6tvBzaJGHL` | Paid Plan Purchase | Plan: `learners` | `HlIMMOXKvHQVbha00XMyROHez8I2`<br>(Test User) | `completed` | ₹1 INR<br>(`pay_Tm3HibsFvKIhM5`) | 2026-10-10<br>03:10:41 UTC | ⚠️ **Nominal Price:** User doc has `purchasedPlans: ["learners"]` (in sync). Catalog price ₹149/₹299, but purchased at ₹1. |
| **14** | `order_TmD9lmQBwmPczw` | Paid Plan Purchase | Plan: `innovators` | `4RQ4XAmQolZgj63UoDnkE6fkImY2`<br>(Aashish Mishra) | `completed` | ₹1 INR<br>(`pay_TmD9q2NQ39Co0A`) | 2026-10-10<br>12:50:03 UTC | ⚠️ **Nominal Price:** User doc has `purchasedPlans: ["fellowship", "innovators"]` (in sync). Has full customer object (`aashishmishra9265@gmail.com`). Catalog price ₹399/₹599, but purchased at ₹1. |
| **15** | `order_test_failed_999` | Test Webhook / Failure | None | `user_test_failed_999`<br>(NON-EXISTENT) | `failed` | N/A<br>(Omitted) | 2026-10-28<br>13:15:20 UTC | ⚠️ **Orphaned User FK:** `user_test_failed_999` not in `users`. Injected by `scripts/test-refund-flow.js`. Dropped amount field from webhook payload. |
| **16** | `order_test_processed_888` | Test Webhook / Refund | None | `null`<br>(MISSING) | `refunded` | ₹499 INR<br>(in `refundDetails`) | 2026-10-28<br>13:15:21 UTC | ⚠️ **Totally Orphaned Record:** Has no `userId`, no item reference, no `customer`, no standard `financials` object. Injected by `scripts/test-refund-flow.js`. |

---

## 3. Deep Dive into Relational Inconsistencies & Data Loops

### 3.1. Orphaned Records and Broken Foreign Keys
1. **Missing Events:**
   - `ev-test-01` is referenced in 4 purchase docs and 4 user documents (`4RQ4XAmQ...`, `OL7c0Df8...`, `Wjgs31W3...`, `r6EnDRyK...`), but was deleted or never persisted in `events`.
   - `ev-test-gen` is referenced in 5 purchase docs and 2 user documents (`Wjgs31W3...`, `nLN5LFol...`), but does not exist in `events`.
   - `evt_gaia_revolution_2026` in `order_TluMMInanUHd6r` does not exist because the document in Firestore is named `ev-gaia-revolution-webinar-2026`.
2. **Missing Plan Document:**
   - `fellowship` is recorded in `order_TluQ3mfZPegwOy`, `order_TlucTdhiS1VLpK`, and User `4RQ4XAmQ...`'s `purchasedPlans`. However, the collection `plans` only contains:
     - `builder_no_kit`
     - `builder_with_kit`
     - `innovators`
     - `learners`
   - While code fallbacks map `fellowship` -> `builder_no_kit`, Firestore contains no `plans/fellowship` doc.
3. **Missing User Documents:**
   - `order_test_failed_999` references `user_test_failed_999`, which does not exist in Firebase Auth or Firestore `users`.
   - `order_test_processed_888` has no `userId` attribute whatsoever.

### 3.2. Data Loops & State Synchronization Issues
1. **User Profile vs Purchases Ledger Mismatch:**
   - Entitlements are read from both `users/{uid}` and `purchases` where `userId == uid`.
   - User `HlIMMOXKvHQVbha00XMyROHez8I2` has 3 purchase records for `ev-test-gen`, yet his `users` document has **no `registeredEvents` field**.
   - User `4RQ4XAmQolZgj63UoDnkE6fkImY2` paid for `order_TluMMInanUHd6r`, but his `registeredEvents` array contains only `["ev-test-01"]` and omits `evt_gaia_revolution_2026` / `ev-gaia-revolution-webinar-2026`.
2. **Double Enrolment & Counter Distortion:**
   - User `4RQ4XAmQolZgj63UoDnkE6fkImY2` purchased `fellowship` twice. In `plans/builder_no_kit`, `pricing.membersEnrolled` was incremented to **2**, whereas only **1** unique student actually enrolled.
3. **Concurrency Race Condition on Free Registration:**
   - Purchases `free_order_ev-test-gen_1791601063847` and `free_order_ev-test-gen_1791601149985` were generated 883ms apart for the same user without a unique composite transaction ID or idempotency guard.
4. **Bypass of Plan Enrollments Subcollection:**
   - Direct frontend Firestore writes in `checkout-service.ts` bypass backend transactional code, leaving `plans/{planId}/enrollments` empty (0 records across all plans).

### 3.3. Inconsistent Amount Denominations (Rupees vs Subunits)
1. **Paise vs Rupees:**
   - Razorpay expects amounts in paise (`* 100`). The application divides by 100 on capture (`payment.amount / 100`), correctly storing ₹1.00 in `financials.amountPaid`.
2. **Missing `financials` in Failure & Refund Webhooks:**
   - In `backend/api/webhook/razorpay.js`, `payment.failed` omits `financials` completely.
   - `refund.processed` creates documents without `financials: { amountPaid, currency }`, storing only `refundDetails: { amount: 499 }`. Normalizers expecting `financials.amountPaid` evaluate this transaction as ₹0.
3. **Test / Nominal Value Artifacts:**
   - All 5 paid transactions in production are recorded as ₹1 instead of catalog prices (₹39, ₹149, ₹399, ₹999).

---

## 4. Exact Recommendations for Relational Consistency

### Directive 1: Clean Up Stale Test Orders
- Delete or archive the two test artifacts injected by `test-refund-flow.js`:
  - `purchases/order_test_failed_999`
  - `purchases/order_test_processed_888`
- Isolate future test suites to use mock Firestore emulators or separate test databases.

### Directive 2: Resolve Legacy Event & Plan Foreign Keys
1. **Event IDs:**
   - Update `order_TluMMInanUHd6r` in `purchases`: set `eventId = "ev-gaia-revolution-webinar-2026"`.
   - Update User `4RQ4XAmQolZgj63UoDnkE6fkImY2`: append `"ev-gaia-revolution-webinar-2026"` to `registeredEvents` and remove orphaned `"ev-test-01"`.
   - Clean up or migrate references to `ev-test-01` and `ev-test-gen` across users (`OL7c0Df8...`, `Wjgs31W3...`, `r6EnDRyK...`, `nLN5LFol...`, `HlIMMOXKvHQVbha00XMyROHez8I2`).
2. **Plan IDs:**
   - In `purchases/order_TluQ3mfZPegwOy` and `purchases/order_TlucTdhiS1VLpK`: set `planId = "builder_no_kit"`.
   - In User `4RQ4XAmQolZgj63UoDnkE6fkImY2`: replace `"fellowship"` with `"builder_no_kit"` in `purchasedPlans`.
   - Recalculate `plans/builder_no_kit.pricing.membersEnrolled` to **1** (reflecting unique active members).

### Directive 3: Enforce Backend-Only Atomic Writes & Idempotency
1. Remove direct client-side writes to Firestore `purchases` from `webapp/src/services/checkout-service.ts`. All purchase creations must be signed and authorized via `backend/api/verify-payment` or `backend/api/webhook/razorpay.js`.
2. Generate deterministic document IDs for free registrations to guarantee idempotency:
   $$\text{docId} = \text{free\_} + \text{eventId} + \text{\_} + \text{userId}$$
   This mathematically prevents duplicate registrations caused by double clicks or concurrent requests.

### Directive 4: Standardize Financial Schema Across All Transaction States
Ensure all documents in `purchases` conform to a unified TypeScript interface:
```typescript
interface PurchaseRecord {
  id: string; // Razorpay orderId or deterministic free ID
  orderId: string;
  paymentId: string;
  userId: string; // Foreign key -> users/{uid}
  customer: {
    email: string;
    contact?: string;
    name?: string;
  };
  itemType: 'plan' | 'event';
  planId?: string | null; // Canonical ID -> plans/{planId}
  eventId?: string | null; // Canonical ID -> events/{eventId}
  itemName: string;
  financials: {
    amountPaid: number; // Always in INR (Rupees)
    currency: 'INR';
    subunits?: number; // Optional: amount in paise (e.g. 100)
  };
  status: 'completed' | 'failed' | 'refunded' | 'processing';
  failureDetails?: {
    code?: string;
    reason?: string;
    description?: string;
    failedAt: string;
  };
  refundDetails?: {
    refundId?: string;
    amount: number; // In INR
    currency: 'INR';
    arn?: string;
    processedAt: string;
  };
  purchasedAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}
```
