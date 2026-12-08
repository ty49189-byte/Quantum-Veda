# QUANTUM VEDA: COMPREHENSIVE PAYMENT & EVENT ARCHITECTURE MASTER PLAN
*(Version 3.0 - CMS-Ready, Industry-Standard Architecture for Multi-Agent Orchestration)*

## 1. EXECUTIVE SUMMARY & DESIGN DIRECTIVES
This Master Plan outlines the complete overhaul of the Event and Payment architecture, upgrading it to industry standards (comparable to Luma or Eventbrite). It establishes a robust Firestore database schema, a secure server-driven Razorpay checkout flow, and lays the groundwork for a future custom **Content Management System (CMS)**.

**⚠️ CRITICAL AGENT DIRECTIVES:**
- All engineers and components must adhere to the **Tactile Brutalism** design system (Black/Dark Gray backgrounds, Plasma Orange `#f97316` accents, monospace typography, uppercase buttons, sharp un-rounded edges).
- Sub-agents must execute their tasks autonomously and concurrently using multi-agent orchestration (Directive 27).

---

## 2. THE SINGLE-SOURCE-OF-TRUTH SCHEMA (CMS-READY)
*This schema is designed to be easily manipulated by a future React-based Admin CMS.*

### 2.1 Collection: `events`
Separates Public Metadata from Gated Content. The CMS will allow admins to create events as "Drafts", publish them, and dynamically update gated links (like Zoom URLs) minutes before an event starts.

**Document ID Example:** `evt_mission_vikram_2026`
```json
{
  "id": "evt_mission_vikram_2026",
  "cmsState": {
    "status": "Published", // "Draft" | "Published" | "Archived"
    "createdBy": "admin_uid",
    "lastModified": "2026-10-09T12:00:00Z"
  },
  
  // PRICING & INVENTORY (Industry Standard Capacity Tracking)
  "pricing": {
    "currency": "INR",
    "cost": 49,
    "isFree": false,
    "capacity": 100,
    "seatsSold": 0
  },
  
  // PUBLIC METADATA (Visible on Marketing Pages)
  "publicMetadata": {
    "title": "MISSION VIKRAM GUEST LECTURE: The Gaia Revolution",
    "summary": "Join our exclusive Guest Lecture Series uncovering the newest view of the Milky Way.",
    "date": "2026-10-15T18:00:00Z",
    "format": "Live Interactive Webinar",
    "speaker": "Dr. Sudip Das (BIT Mesra)",
    "location": "Google Meet",
    "posterImage": "/images/events/gaia-webinar.jpg"
  },
  
  // GATED UNLOCKABLES (Delivered ONLY post-purchase. Admins can update this via CMS at any time)
  "gatedContent": {
    "meetingUrl": "https://meet.google.com/abc-xyz-123",
    "communityUrl": "https://chat.whatsapp.com/vip-group-link",
    "resources": [
      { "title": "Pre-reading PDF", "url": "https://storage.googleapis.com/.../doc.pdf" }
    ]
  }
}
```

### 2.2 Collection: `purchases` (The Immutable Ledger)
**Document ID:** Razorpay Order ID (e.g., `order_Fk123abcXYZ`) — *Idempotent ledger.*
```json
{
  "orderId": "order_Fk123abcXYZ",
  "paymentId": "pay_Gj987defUVW",
  "userId": "user_abc123",
  "eventId": "evt_mission_vikram_2026",
  "financials": {
    "amountPaid": 49,
    "currency": "INR"
  },
  "status": "completed",
  "purchasedAt": "2026-10-09T12:05:00Z"
}
```

---

## 3. EXECUTION PHASES (FOR PARALLEL SUB-AGENTS)

The Orchestrator AI (Claude/Gemini) must spin up **Four Specialized Sub-Agents** to execute these phases in parallel.

### 🛠️ Sub-Agent 1: Database Seeding & CMS-Prep Specialist
**Tasks:**
1. Create a Node.js seed script (`scripts/seed-v3-events.js`) using Firebase Admin SDK to populate the `events` collection using the CMS-Ready schema above.
2. Update `firestore.rules` to rigorously lock down the database:
   - `events`: `allow read: if resource.data.cmsState.status == 'Published'; allow write: if request.auth.token.admin == true;`
   - `purchases`: `allow read: if request.auth.uid == resource.data.userId; allow write: if false;` (Only Vercel Backend writes).

### 🛡️ Sub-Agent 2: Vercel Backend Security Specialist
**Tasks:**
1. **`api/create-order.js`**: Fetch the event document from Firestore, verify `seatsSold < capacity`, extract `pricing.cost`, and generate the Razorpay order using that true cost.
2. **`api/verify-payment.js`**: 
   - Verify the Razorpay cryptographic HMAC signature.
   - Use `razorpay.payments.fetch(paymentId)` to extract the user's `contact` (Phone) and `email`.
   - Use Firebase Admin to transactionally write the `purchases` ledger and increment `seatsSold` in the event document.

### 🌐 Sub-Agent 3: Razorpay Webhook Specialist
**Tasks:**
1. Create `api/webhook/razorpay.js` to listen for `payment.captured`.
2. Implement industry-standard fallback: If the user's browser crashes, this webhook verifies the signature and writes the purchase record to Firestore to guarantee no dropped orders.

### 💻 Sub-Agent 4: Frontend UI & Dashboard Specialist
**Tasks:**
1. **Razorpay Prefill:** Update `use-checkout.ts` to pass `contact: ""` (empty string) to Razorpay, forcing the user to type their Mobile Number.
2. **Dynamic UI (`/events`)**: Update `events-board.tsx` to read the new schema, strictly adhering to the Brutalist design directives.
3. **Dashboard Unlocking (`/dashboard`)**: Build the "Payment History" transaction ledger. When a registered event is selected, reveal the `gatedContent` via massive Brutalist buttons (**[ JOIN GOOGLE MEET ]**, **[ VIP WHATSAPP ]**).
