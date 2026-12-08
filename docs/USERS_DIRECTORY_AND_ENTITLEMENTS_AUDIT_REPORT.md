# Quantum Veda - Users Directory & Enrolled Entitlements Comprehensive Audit Report

**Audit Date:** October 29, 2026  
**Auditor:** Subagent 4 - Users Directory & Enrolled Entitlements Auditor  
**Scope:** Firestore `users` collection, cross-referenced with `plans`, `events`, and `purchases` collections.

---

## 1. Executive Summary & Collection Demographics

A complete, deep inspection of the Firestore database was performed across all collections (`users`, `plans`, `events`, `purchases`, `events_private`, `_admin_credentials`).

### Key Census Findings:
- **Total User Documents in Firestore `users`:** **19 documents**
  - **16 Users with Recorded Login Sessions (`lastLoginAt`):** Matches the expected 16-user active user base.
  - **2 Users Registered Without Login:** Created in early database seeding/registration without active sessions (`SSkN7rkkrKd95pQXcHazrmjrb342`, `bdtnA2x0zFZAbUzL05IdZ4pnahq2`).
  - **1 Seed/Test Account:** `ZyRa7iEUZGWm104CRtkL4AYt6Ua2` (`test.cadet@quantumveda.in`, `role: 'tester'`, `isSeedAccount: true`).
- **Active Plans in Firestore (`plans`):** **4 documents**
  - `builder_no_kit`: *Mission Vikram: Builder Program (Digital Track)*
  - `builder_with_kit`: *Mission Vikram: Builder Program (With Hardware Kit)*
  - `innovators`: *Mission Vikram: Innovators Program*
  - `learners`: *Mission Vikram: Learners Program*
- **Active Events in Firestore (`events`):** **12 documents**
  - `ev-gaia-revolution-webinar-2026`
  - `evt_black_holes_2025`
  - `evt_earth_space_science_101_lecture_1` through `lecture_4`
  - `evt_gravity_2025`, `evt_green_rocket_era_2025`, `evt_milky_way_galaxy_2025`, `evt_quantum_applications_aerospace_2025`, `evt_stars_life_cycle_2025`, `evt_unsteady_aerodynamics_2025`
- **Total Purchases Recorded (`purchases`):** **16 documents** (9 free registrations, 5 paid orders, 2 synthetic test failure/refund records).

---

## 2. Complete User Directory & Entitlements Census

Below is the definitive mapping of all 19 user documents in the Firestore `users` collection:

| # | UID / Document ID | Full Name | Email Address | `purchasedPlans` | `registeredEvents` | `createdAt` | `lastLoginAt` | Status / Notes |
|---|-------------------|-----------|---------------|------------------|--------------------|-------------|---------------|----------------|
| 1 | `13EqEiDcryWyO689NtkElNFuu1X2` | Pratosh Rajput | `rajputpratosh50@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-15T11:23:17.825Z` | Active User (No purchases) |
| 2 | `17IlHP94kQQn8k2EQsZkImm2bN72` | manan Desai | `manan782@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-28T11:56:46.910Z` | Active User (Recent login) |
| 3 | `4RQ4XAmQolZgj63UoDnkE6fkImY2` | Aashish Mishra | `aashishmishra9265@gmail.com` | `["fellowship", "innovators"]` | `["ev-test-01"]` | `2026-10-08T12:53:55.710Z` | `2026-10-12T12:15:00.212Z` | **DISCREPANCIES IDENTIFIED** (Legacy plan `fellowship`, test event `ev-test-01`, missing paid event) |
| 4 | `D57MbkXHkqfZYPHdMFaV6nK8HZy2` | Akshat Akshat | `akshatakshat7032@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-14T19:08:09.949Z` | Active User (No purchases) |
| 5 | `FGgpagDsngShHu0JSiLzNNeX7lH3` | Harrsad Mahen | `harrsadmahen28@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-16T07:04:02.238Z` | Active User (No purchases) |
| 6 | `HVD7OAM0wSQl3MZfFyiyss00usA2` | Akshara Pal | `aksharapal149@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-12T04:09:02.514Z` | Active User (No purchases) |
| 7 | `HhTlcfOu5meGwjwwp1YBK8IAkyR2` | Satvik | `satvik2782817@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-29T10:32:51.893Z` | Active User (Logged in today) |
| 8 | `HlIMMOXKvHQVbha00XMyROHez8I2` | Test User A | `test.lead@quantumveda.in` | `["learners"]` | `[]` *(undefined)* | `2026-10-08T11:57:41.122Z` | `2026-10-24T17:17:09.004Z` | **PARTIAL SYNC** (Active Learners plan; 3 test event purchases omitted) |
| 9 | `OIk7IZI7hNNsScpaqUApkDvNicO2` | Satvik Yadav | `satvikyadav491@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `2026-10-09T18:34:24.599Z` | `2026-10-21T13:42:49.778Z` | Active User (No purchases) |
| 10 | `OL7c0Df8WCTNd0EmXQJ8NEUqcxd2` | Viren Kushwaha | `virenkushwaha910@gmail.com` | `[]` *(undefined)* | `["ev-test-01"]` | `null` | `2026-10-10T12:46:25.257Z` | **DISCREPANCY** (Test event `ev-test-01` enrolled) |
| 11 | `SSkN7rkkrKd95pQXcHazrmjrb342` | Aashish Mishra | `aashishmishra6483@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `2026-10-08T17:36:25.038Z` | `null` | Dormant/Secondary Account (No login) |
| 12 | `Wjgs31W3gRUGtc3KbUf37suhGPi1` | Ayush Kumar | `akumarcbr563@gmail.com` | `[]` *(undefined)* | `["ev-test-gen", "ev-test-01"]` | `null` | `2026-10-10T11:15:30.617Z` | **DISCREPANCY** (Test events `ev-test-gen`, `ev-test-01` enrolled) |
| 13 | `YVBr5xOB12MhuUvP8cjDZYdwlk93` | Quzar | `quzarhq@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-14T18:43:45.624Z` | Active User (No purchases) |
| 14 | `ZyRa7iEUZGWm104CRtkL4AYt6Ua2` | Test Cadet | `test.cadet@quantumveda.in` | `[]` | `[]` | `2026-10-18T06:20:08.737Z` | `2026-10-24T17:16:44.831Z` | Synthetic Seed Tester (`role: 'tester'`, `isSeedAccount: true`) |
| 15 | `aExzf2cKowWcm1ztLuIBpUfPHFx1` | THE QUANTUM VEDA | `thequantumveda42@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-14T19:12:46.323Z` | Platform Admin/Service Account |
| 16 | `b9H23HVlN4WKZK48x7J2H0dM6rW2` | KHUSHYAL CHAUHAN | `pc7668646@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `null` | `2026-10-13T15:59:34.375Z` | Active User (No purchases) |
| 17 | `bdtnA2x0zFZAbUzL05IdZ4pnahq2` | Dinesh Shukla | `dskcil2019@gmail.com` | `[]` *(undefined)* | `[]` *(undefined)* | `2026-10-08T12:56:49.760Z` | `null` | Created Account (No login session recorded) |
| 18 | `nLN5LFolI1P8T0Pzt6RZLgsc2FE3` | Test User B | `test.secondary@quantumveda.in` | `[]` *(undefined)* | `["ev-test-gen"]` | `2026-10-08T12:00:41.216Z` | `2026-10-10T11:44:12.819Z` | **DISCREPANCY** (Test event `ev-test-gen` enrolled) |
| 19 | `r6EnDRyKTEO4cFW55ScRd6wNeL22` | Kartiktopwal | `kartiktopwal007@gmail.com` | `[]` *(undefined)* | `["ev-test-01"]` | `null` | `2026-10-14T19:07:38.391Z` | **DISCREPANCY** (Test event `ev-test-01` enrolled) |

---

## 3. Forensic Identification of Discrepancies

### Discrepancy 1: Plan Entitlement Mismatch (`"fellowship"` vs Active Plans)
* **Affected User:** `4RQ4XAmQolZgj63UoDnkE6fkImY2` (Aashish Mishra, `aashishmishra9265@gmail.com`)
* **Current Value in User Doc:** `purchasedPlans: ["fellowship", "innovators"]`
* **Underlying Root Cause:** 
  In the initial launch curriculum, the 1-year Builder Program was named `"fellowship"`. In subsequent releases and in `scripts/seed-plans.js`, this was restructured into `builder_no_kit` and `builder_with_kit`. 
  Codebase references in `backend/api/create-order.js` (line 57) and `backend/api/verify-payment.js` (line 23) explicitly declare:
  ```javascript
  if (cleaned === 'fellowship') return 'builder_no_kit';
  ```
* **Purchases Audit:**
  The user holds two completed purchase records for fellowship:
  1. `order_TluQ3mfZPegwOy` (`planId: "fellowship"`, Amount: ₹1, Status: `completed`)
  2. `order_TlucTdhiS1VLpK` (`planId: "fellowship"`, Amount: ₹1, Status: `completed` - Duplicate purchase)
* **Impact:** 
  The frontend expects active plan IDs (`builder_no_kit`, `builder_with_kit`, `innovators`, `learners`). Having `"fellowship"` can cause tier feature checks to fail unless legacy compatibility fallbacks trigger.

---

### Discrepancy 2: Enrolled in Non-Existent Events (`"ev-test-01"`, `"ev-test-gen"`)
* **Affected Users (5 users):**
  1. `4RQ4XAmQolZgj63UoDnkE6fkImY2` (Aashish Mishra): contains `["ev-test-01"]`
  2. `OL7c0Df8WCTNd0EmXQJ8NEUqcxd2` (Viren Kushwaha): contains `["ev-test-01"]`
  3. `Wjgs31W3gRUGtc3KbUf37suhGPi1` (Ayush Kumar): contains `["ev-test-gen", "ev-test-01"]`
  4. `nLN5LFolI1P8T0Pzt6RZLgsc2FE3` (Test User B): contains `["ev-test-gen"]`
  5. `r6EnDRyKTEO4cFW55ScRd6wNeL22` (Kartiktopwal): contains `["ev-test-01"]`
* **Underlying Root Cause:** 
  During early development and CMS verification, mock events with IDs `ev-test-01` (*"Testing The CMS For Event"*) and `ev-test-gen` (*"Testing Event management"*) were created. Real users participated in zero-rupee testing. These mock events were subsequent deleted or omitted from the production `events` collection (which currently only contains 12 production webinars and courses).
* **Impact:**
  When these users navigate to their dashboard or event listings, the frontend attempts to resolve `ev-test-01` or `ev-test-gen`, resulting in broken cards or `404 Event Not Found` errors.

---

### Discrepancy 3: Paid Event Purchase Missing from User Document
* **Affected User:** `4RQ4XAmQolZgj63UoDnkE6fkImY2` (Aashish Mishra)
* **The Purchase Record:**
  - `orderId`: `order_TluMMInanUHd6r`
  - `paymentId`: `pay_TluMchDOWTVRHF`
  - `itemType`: `"event"`
  - `eventId`: `"evt_gaia_revolution_2026"`
  - `itemName`: `"MISSION VIKRAM GUEST LECTURE SERIES: The Gaia Revolution"`
  - `status`: `"completed"`
  - `financials`: `amountPaid: 1, currency: "INR"`
  - `purchasedAt`: `2026-10-09T18:27:02.920Z`
* **The Discrepancy:**
  In the user's document (`users/4RQ4XAmQolZgj63UoDnkE6fkImY2`), `registeredEvents` contains only `["ev-test-01"]`. The paid webinar **was NEVER added** to his `registeredEvents`!
* **Cross-Collection ID Mismatch:**
  In `purchases`, the event is registered as `evt_gaia_revolution_2026`. However, in the `events` collection, the document ID is `ev-gaia-revolution-webinar-2026`! The user paid real money (Razorpay transaction verified) but was denied access due to an unsynchronized webhook / payment callback and mismatched ID naming convention.

---

### Discrepancy 4: Multiple Free Purchases Not Added to User Doc
* **Affected User:** `HlIMMOXKvHQVbha00XMyROHez8I2` (Test User A, `test.lead@quantumveda.in`)
* **The Purchase Records:**
  - `free_order_ev-test-gen_1791601063847` (completed)
  - `free_order_ev-test-gen_1791601149985` (completed)
  - `free_order_ev-test-gen_1791603001692` (completed)
* **The Discrepancy:**
  User doc `registeredEvents` is `undefined`. Because `ev-test-gen` is a deprecated test event, these test orders were never synchronized, leaving 3 redundant ledger entries.

---

### Discrepancy 5: Orphaned Purchases in the `purchases` Collection
* **Purchase `order_test_failed_999`:**
  - `userId`: `"user_test_failed_999"` (Foreign Key Broken - does not exist in `users`)
  - `status`: `"failed"`
* **Purchase `order_test_processed_888`:**
  - `userId`: `undefined` (No user reference)
  - `status`: `"refunded"`
* **Root Cause:** Injected by automated backend webhook integration tests (`scripts/test-refund-flow.js`).

---

### Discrepancy 6: User Document Schema Inconsistencies & Missing Properties
* **Missing `purchasedPlans` & `registeredEvents` Fields:**
  14 out of 19 user documents completely lack `purchasedPlans` and `registeredEvents` properties (`undefined`). When accessed in frontend React code, if unhandled, this causes `Cannot read properties of undefined (reading 'includes')` crashes.
* **Missing `createdAt` Timestamps:**
  12 user documents (Users 1, 2, 4, 5, 6, 7, 10, 12, 13, 15, 16, 19) have `createdAt: undefined`.
* **Missing `lastLoginAt` Timestamps:**
  2 users (`SSkN7rkkrKd95pQXcHazrmjrb342`, `bdtnA2x0zFZAbUzL05IdZ4pnahq2`) have `null`/missing login timestamps.
* **Duplicate User Profiles in Database:**
  - **Aashish Mishra:**
    - Profile A (`4RQ4XAmQolZgj63UoDnkE6fkImY2`): Primary active (`aashishmishra9265@gmail.com`), phone `+919265210412`, plans and orders.
    - Profile B (`SSkN7rkkrKd95pQXcHazrmjrb342`): Secondary (`aashishmishra6483@gmail.com`), created 2026-10-08, never logged in.
  - **Test User Profiles:**
    - Profile A (`HlIMMOXKvHQVbha00XMyROHez8I2`): Primary active (`test.lead@quantumveda.in`), holds active `learners` plan.
    - Profile B (`nLN5LFolI1P8T0Pzt6RZLgsc2FE3`): Secondary (`test.secondary@quantumveda.in`), holds `ev-test-gen` registration.

---

## 4. Comprehensive Remediation Plan & Exact Fixes

An automated migration engine has been constructed and validated in `scripts/fix-user-entitlements.mjs`.

### Exact Remediation Protocol:

#### Fix 1: Normalize Plan Entitlements
* Update `users/4RQ4XAmQolZgj63UoDnkE6fkImY2`:
  - Replace `"fellowship"` with `"builder_no_kit"`.
  - Final `purchasedPlans`: `["builder_no_kit", "innovators"]`.
* Update purchase records `order_TluQ3mfZPegwOy` and `order_TlucTdhiS1VLpK`:
  - Set `planId: "builder_no_kit"`.
  - Add `metadata.originalPlanId: "fellowship"`.

#### Fix 2: Grant Paid Event Access & Remove Non-Existent Events
* Update `users/4RQ4XAmQolZgj63UoDnkE6fkImY2`:
  - Add active event `ev-gaia-revolution-webinar-2026`.
  - Remove `ev-test-01`.
  - Final `registeredEvents`: `["ev-gaia-revolution-webinar-2026"]`.
* Clean dummy events from remaining users:
  - `OL7c0Df8WCTNd0EmXQJ8NEUqcxd2`: Set `registeredEvents: []`.
  - `Wjgs31W3gRUGtc3KbUf37suhGPi1`: Set `registeredEvents: []`.
  - `nLN5LFolI1P8T0Pzt6RZLgsc2FE3`: Set `registeredEvents: []`.
  - `r6EnDRyKTEO4cFW55ScRd6wNeL22`: Set `registeredEvents: []`.
  - `HlIMMOXKvHQVbha00XMyROHez8I2`: Set `registeredEvents: []`.

#### Fix 3: Schema Normalization Across All User Documents
* For all users where `purchasedPlans` is missing: initialize as `[]`.
* For all users where `registeredEvents` is missing: initialize as `[]`.
* For all users where `createdAt` is missing: backfill with `lastLoginAt` (or `2026-10-08T12:00:00.000Z` if login is also missing).
* Stamp `updatedAt: new Date().toISOString()`.

#### Fix 4: Purchases Collection Sanitation
* Flag test orders `order_test_failed_999` and `order_test_processed_888` with `isTestRecord: true` (or delete in staging).
* Add alias pointer in `order_TluMMInanUHd6r`:
  - Add `activeEventId: "ev-gaia-revolution-webinar-2026"`.

---

## 5. Execution Verification

The fix script is available at:
`C:\Users\divya\Downloads\quantum-veda\scripts\fix-user-entitlements.mjs`

To run in preview/dry-run mode:
```powershell
node scripts/fix-user-entitlements.mjs
```

To apply live changes to Firestore:
```powershell
node scripts/fix-user-entitlements.mjs --execute
```
