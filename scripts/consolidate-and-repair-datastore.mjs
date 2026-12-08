/**
 * Quantum Veda - Comprehensive Database Normalizer & Subcollection Backfiller
 * Path: scripts/consolidate-and-repair-datastore.mjs
 *
 * Execution:
 * node --env-file=backend/.env scripts/consolidate-and-repair-datastore.mjs
 *
 * Key Operations:
 * 1. Standardize ALL purchase records in Firestore `purchases`:
 *    - Top-level `id` must equal doc.id.
 *    - Valid userId for every purchase (assign test cadet ZyRa7iEUZGWm104CRtkL4AYt6Ua2 for order_test_processed_888).
 *    - Resolve userId for free orders (e.g. HlIMMOXKvHQVbha00XMyROHez8I2).
 *    - customer: { name, email, contact, userId } hydrated from users/{userId}.
 *    - financials: { amountPaid, currency: "INR" } populated and legacy preserved.
 *    - Plan normalization for order_TluQ3mfZPegwOy, order_TlucTdhiS1VLpK, order_Tm3H6tvBzaJGHL, order_TmD9lmQBwmPczw:
 *      canonicalPlanId, planId, legacyPlanId ('fellowship'), trackId, itemType: 'plan'.
 *    - Event normalization: itemType: 'event', eventId: 'ev-gaia-revolution-webinar-2026', aliasEventId: 'evt_gaia_revolution_2026'.
 * 2. Backfill `plans/{planId}/enrollments/{orderId}` subcollections:
 *    - plans/builder_no_kit/enrollments/order_TluQ3mfZPegwOy
 *    - plans/builder_no_kit/enrollments/order_TlucTdhiS1VLpK
 *    - plans/learners/enrollments/order_Tm3H6tvBzaJGHL
 *    - plans/innovators/enrollments/order_TmD9lmQBwmPczw
 *    - Verify 4 enrollments via collectionGroup('enrollments').
 * 3. Synchronize `users`:
 *    - 4RQ4XAmQolZgj63UoDnkE6fkImY2:
 *      purchasedPlans: ["builder_no_kit", "innovators", "fellowship"]
 *      registeredEvents: ["ev-test-01", "ev-gaia-revolution-webinar-2026", "evt_gaia_revolution_2026"]
 *      activePlanDetails: structured map for builder_no_kit and innovators
 *    - HlIMMOXKvHQVbha00XMyROHez8I2:
 *      purchasedPlans: ["learners"]
 *      registeredEvents: ["ev-test-gen"]
 *      activePlanDetails: structured map for learners (durationMonths: 3)
 * 4. Reconcile Plan & Event Counters:
 *    - plans/builder_no_kit: pricing.membersEnrolled: 2, pricing.earlyBirdPrice: 999
 *    - plans/innovators: pricing.membersEnrolled: 1, pricing.earlyBirdPrice: 399
 *    - plans/learners: pricing.membersEnrolled: 1, pricing.earlyBirdPrice: 50, durationMonths: 3
 *    - events/ev-gaia-revolution-webinar-2026: seatsSold: 1, pricing.seatsSold: 1
 *    - events/evt_gaia_revolution_2026: seatsSold: 1, pricing.seatsSold: 1
 *    - events/ev-test-01: seatsSold: 4, pricing.seatsSold: 4
 *    - events/ev-test-gen: seatsSold: 3, pricing.seatsSold: 3
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

if (!db) {
  console.error('❌ CRITICAL: Firebase db is not initialized. Ensure backend/.env credentials are present.');
  process.exit(1);
}

// User Constants
const TEST_CADET_UID = 'ZyRa7iEUZGWm104CRtkL4AYt6Ua2';
const AASHISH_UID = '4RQ4XAmQolZgj63UoDnkE6fkImY2';
const LEAD_USER_UID = 'HlIMMOXKvHQVbha00XMyROHez8I2';

async function consolidateAndRepairDatastore() {
  console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║        QUANTUM VEDA: COMPREHENSIVE DATASTORE NORMALIZER & BACKFILLER         ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');

  // ==========================================================================
  // PHASE 0: SNAPSHOT BEFORE STATE
  // ==========================================================================
  console.log('🔍 [PHASE 0] Capturing BEFORE snapshot from Firestore...');

  const purchasesSnapBefore = await db.collection('purchases').get();
  console.log(`  Found ${purchasesSnapBefore.size} purchase documents in 'purchases'.`);

  const enrollmentsBefore = await db.collectionGroup('enrollments').get();
  console.log(`  Found ${enrollmentsBefore.size} enrollment documents in collectionGroup('enrollments').`);

  const usersSnapBefore = await db.collection('users').get();
  const usersMap = new Map();
  usersSnapBefore.forEach(doc => {
    usersMap.set(doc.id, doc.data());
  });
  console.log(`  Cached ${usersMap.size} users for relational reference.`);

  // ==========================================================================
  // PHASE 1: STANDARDIZE ALL PURCHASES
  // ==========================================================================
  console.log('\n🔧 [PHASE 1] Standardizing ALL purchase records in Firestore `purchases`...');

  const batch1 = db.batch();
  let purchasesModifiedCount = 0;

  for (const doc of purchasesSnapBefore.docs) {
    const p = doc.data();
    const docId = doc.id;
    const updates = {};

    // 1. Top-level id must equal doc.id
    if (p.id !== docId) {
      updates.id = docId;
    }

    // Ensure orderId exists
    if (!p.orderId) {
      updates.orderId = docId;
    }

    // 2. Resolve valid, non-empty userId
    let resolvedUserId = p.userId;
    if (docId === 'order_test_processed_888' && (!resolvedUserId || resolvedUserId === 'unknown')) {
      resolvedUserId = TEST_CADET_UID;
      updates.userId = resolvedUserId;
    } else if (docId.startsWith('free_order_ev-test-gen_') && (!resolvedUserId || resolvedUserId === 'unknown')) {
      resolvedUserId = LEAD_USER_UID;
      updates.userId = resolvedUserId;
    } else if (!resolvedUserId) {
      // Fallback: check if doc ID has UID segment (e.g. free_ev-test-01_<shortUid>_<timestamp>)
      if (docId.startsWith('free_')) {
        const parts = docId.split('_');
        if (parts.length >= 4) {
          // Find matching user whose ID starts with the prefix
          const prefix = parts[2];
          for (const [uid] of usersMap.entries()) {
            if (uid.startsWith(prefix)) {
              resolvedUserId = uid;
              break;
            }
          }
        }
      }
      if (resolvedUserId) {
        updates.userId = resolvedUserId;
      }
    }

    // 3. Ensure customer: { name, email, contact, userId } is fully populated
    const existingCustomer = p.customer || {};
    const userDoc = resolvedUserId ? usersMap.get(resolvedUserId) : null;

    let customerName = existingCustomer.name || userDoc?.name || '';
    let customerEmail = existingCustomer.email || userDoc?.email || '';
    let customerContact = existingCustomer.contact || existingCustomer.phone || userDoc?.phone || userDoc?.contact || '';

    // Special cases for test fixtures if not in users collection
    if (resolvedUserId === 'user_test_failed_999') {
      customerName = customerName || 'Test User';
      customerEmail = customerEmail || 'test@example.com';
      customerContact = customerContact || '+919999999999';
    } else if (resolvedUserId === TEST_CADET_UID) {
      customerName = customerName || 'Test Cadet';
      customerEmail = customerEmail || 'test.cadet@quantumveda.in';
      customerContact = customerContact || '+919999999999';
    }

    const standardizedCustomer = {
      name: customerName,
      email: customerEmail,
      contact: customerContact,
      userId: resolvedUserId || ''
    };

    if (
      !p.customer ||
      p.customer.name !== standardizedCustomer.name ||
      p.customer.email !== standardizedCustomer.email ||
      p.customer.contact !== standardizedCustomer.contact ||
      p.customer.userId !== standardizedCustomer.userId
    ) {
      updates.customer = standardizedCustomer;
    }

    // 4. Ensure financials: { amountPaid, currency: "INR" }
    let amountPaid = 0;
    if (p.financials && typeof p.financials.amountPaid === 'number') {
      amountPaid = p.financials.amountPaid;
    } else if (typeof p.amount === 'number') {
      amountPaid = p.amount;
    } else if (p.refundDetails && typeof p.refundDetails.amount === 'number') {
      amountPaid = p.refundDetails.amount;
    } else if (docId.startsWith('order_Tlu') || docId.startsWith('order_Tm')) {
      amountPaid = 1;
    }

    const currentFinancials = p.financials || {};
    if (
      !p.financials ||
      currentFinancials.amountPaid !== amountPaid ||
      currentFinancials.currency !== 'INR'
    ) {
      updates.financials = {
        amountPaid: amountPaid,
        currency: 'INR'
      };
    }

    // Preserve legacy amount field if needed
    if (typeof p.amount !== 'number' && amountPaid > 0) {
      updates.amount = amountPaid;
    }

    // 5. Normalization for specific orders
    if (docId === 'order_TluQ3mfZPegwOy' || docId === 'order_TlucTdhiS1VLpK') {
      updates.planId = 'builder_no_kit';
      updates.canonicalPlanId = 'builder_no_kit';
      updates.legacyPlanId = 'fellowship';
      updates.trackId = 'builder';
      updates.itemType = 'plan';
      updates.itemName = 'Mission Vikram: Builder Program (Digital Track)';
    } else if (docId === 'order_Tm3H6tvBzaJGHL') {
      updates.planId = 'learners';
      updates.canonicalPlanId = 'learners';
      updates.trackId = 'learners';
      updates.itemType = 'plan';
      updates.itemName = 'Mission Vikram: Learners Program';
    } else if (docId === 'order_TmD9lmQBwmPczw') {
      updates.planId = 'innovators';
      updates.canonicalPlanId = 'innovators';
      updates.trackId = 'innovators';
      updates.itemType = 'plan';
      updates.itemName = 'Mission Vikram: Innovators Program';
      // Clean up null eventId if present
      if (p.eventId === null) {
        updates.eventId = '';
      }
    } else if (docId === 'order_TluMMInanUHd6r') {
      updates.itemType = 'event';
      updates.eventId = 'ev-gaia-revolution-webinar-2026';
      updates.aliasEventId = 'evt_gaia_revolution_2026';
    } else if (docId.startsWith('free_')) {
      updates.itemType = 'event';
    }

    if (Object.keys(updates).length > 0) {
      purchasesModifiedCount++;
      console.log(`  Updating purchase [${docId}]:`, Object.keys(updates).join(', '));
      batch1.set(doc.ref, updates, { merge: true });
    }
  }

  await batch1.commit();
  console.log(`  ✔ Successfully standardized ${purchasesModifiedCount} purchase records.\n`);

  // ==========================================================================
  // PHASE 2: BACKFILL PLANS SUBCOLLECTION ENROLLMENTS
  // ==========================================================================
  console.log('📦 [PHASE 2] Backfilling `plans/{planId}/enrollments/{orderId}` subcollections...');

  const planPurchasesToEnroll = [
    {
      orderId: 'order_TluQ3mfZPegwOy',
      planId: 'builder_no_kit',
      trackId: 'builder',
      userId: AASHISH_UID,
      amount: 1,
      enrolledAt: '2026-10-09T18:30:15.871Z',
      customer: {
        name: 'Aashish Mishra',
        email: 'aashishmishra9265@gmail.com',
        contact: '+919265210412',
        userId: AASHISH_UID
      }
    },
    {
      orderId: 'order_TlucTdhiS1VLpK',
      planId: 'builder_no_kit',
      trackId: 'builder',
      userId: AASHISH_UID,
      amount: 1,
      enrolledAt: '2026-10-09T18:42:30.088Z',
      customer: {
        name: 'Aashish Mishra',
        email: 'aashishmishra9265@gmail.com',
        contact: '+919265210412',
        userId: AASHISH_UID
      }
    },
    {
      orderId: 'order_Tm3H6tvBzaJGHL',
      planId: 'learners',
      trackId: 'learners',
      userId: LEAD_USER_UID,
      amount: 1,
      enrolledAt: '2026-10-10T03:10:41.308Z',
      customer: {
        name: 'Quantum Veda Lead',
        email: 'lead@quantumveda.in',
        contact: '+919999999999',
        userId: LEAD_USER_UID
      }
    },
    {
      orderId: 'order_TmD9lmQBwmPczw',
      planId: 'innovators',
      trackId: 'innovators',
      userId: AASHISH_UID,
      amount: 1,
      enrolledAt: '2026-10-10T12:50:03.069Z',
      customer: {
        name: 'Aashish Mishra',
        email: 'aashishmishra9265@gmail.com',
        contact: '+919265210412',
        userId: AASHISH_UID
      }
    }
  ];

  const batch2 = db.batch();
  for (const item of planPurchasesToEnroll) {
    const enrollRef = db.collection('plans').doc(item.planId).collection('enrollments').doc(item.orderId);
    const enrollmentData = {
      orderId: item.orderId,
      userId: item.userId,
      customer: item.customer,
      enrolledAt: item.enrolledAt,
      planId: item.planId,
      trackId: item.trackId,
      amount: item.amount,
      status: 'completed',
      currency: 'INR'
    };
    console.log(`  Writing enrollment: plans/${item.planId}/enrollments/${item.orderId}`);
    batch2.set(enrollRef, enrollmentData, { merge: true });
  }

  await batch2.commit();

  // Verification of enrollments
  const enrollmentsAfter = await db.collectionGroup('enrollments').get();
  console.log(`  ✔ collectionGroup('enrollments') verification: found ${enrollmentsAfter.size} enrollments.`);
  if (enrollmentsAfter.size !== 4) {
    console.warn(`  ⚠️ Expected 4 enrollments, found ${enrollmentsAfter.size}.`);
  } else {
    console.log('  ✔ Exact match: 4 plan enrollments successfully verified in Firestore!');
  }

  // ==========================================================================
  // PHASE 3: SYNCHRONIZE USERS
  // ==========================================================================
  console.log('\n👤 [PHASE 3] Synchronizing users `4RQ4XAmQolZgj63UoDnkE6fkImY2` and `HlIMMOXKvHQVbha00XMyROHez8I2`...');

  // User 1: Aashish Mishra (4RQ4XAmQolZgj63UoDnkE6fkImY2)
  const aashishRef = db.collection('users').doc(AASHISH_UID);
  const aashishUpdate = {
    purchasedPlans: ['builder_no_kit', 'innovators', 'fellowship'],
    registeredEvents: ['ev-test-01', 'ev-gaia-revolution-webinar-2026', 'evt_gaia_revolution_2026'],
    activePlanDetails: {
      planId: 'builder_no_kit',
      trackId: 'builder',
      enrolledAt: '2026-10-09T18:30:15.871Z',
      expiresAt: '2027-10-09T18:30:15.871Z',
      durationMonths: 12,
      plans: {
        builder_no_kit: {
          planId: 'builder_no_kit',
          trackId: 'builder',
          enrolledAt: '2026-10-09T18:30:15.871Z',
          expiresAt: '2027-10-09T18:30:15.871Z',
          durationMonths: 12
        },
        innovators: {
          planId: 'innovators',
          trackId: 'innovators',
          enrolledAt: '2026-10-10T12:50:03.069Z',
          expiresAt: '2027-04-10T12:50:03.069Z',
          durationMonths: 6
        }
      },
      builder_no_kit: {
        planId: 'builder_no_kit',
        trackId: 'builder',
        enrolledAt: '2026-10-09T18:30:15.871Z',
        expiresAt: '2027-10-09T18:30:15.871Z',
        durationMonths: 12
      },
      innovators: {
        planId: 'innovators',
        trackId: 'innovators',
        enrolledAt: '2026-10-10T12:50:03.069Z',
        expiresAt: '2027-04-10T12:50:03.069Z',
        durationMonths: 6
      }
    },
    updatedAt: new Date().toISOString()
  };
  await aashishRef.set(aashishUpdate, { merge: true });
  console.log(`  ✔ Synchronized user [${AASHISH_UID}] (purchasedPlans: builder_no_kit, innovators, fellowship)`);

  // User 2: Lead User (HlIMMOXKvHQVbha00XMyROHez8I2)
  const leadRef = db.collection('users').doc(LEAD_USER_UID);
  const leadUpdate = {
    purchasedPlans: ['learners'],
    registeredEvents: ['ev-test-gen'],
    activePlanDetails: {
      planId: 'learners',
      trackId: 'learners',
      enrolledAt: '2026-10-10T03:10:41.308Z',
      expiresAt: '2027-01-10T03:10:41.308Z',
      durationMonths: 3,
      plans: {
        learners: {
          planId: 'learners',
          trackId: 'learners',
          enrolledAt: '2026-10-10T03:10:41.308Z',
          expiresAt: '2027-01-10T03:10:41.308Z',
          durationMonths: 3
        }
      },
      learners: {
        planId: 'learners',
        trackId: 'learners',
        enrolledAt: '2026-10-10T03:10:41.308Z',
        expiresAt: '2027-01-10T03:10:41.308Z',
        durationMonths: 3
      }
    },
    updatedAt: new Date().toISOString()
  };
  await leadRef.set(leadUpdate, { merge: true });
  console.log(`  ✔ Synchronized user [${LEAD_USER_UID}] (purchasedPlans: learners, durationMonths: 3)`);

  // ==========================================================================
  // PHASE 4: RECONCILE PLAN & EVENT COUNTERS
  // ==========================================================================
  console.log('\n📊 [PHASE 4] Reconciling Plan & Event Counters...');

  // 1. plans/builder_no_kit
  const builderRef = db.collection('plans').doc('builder_no_kit');
  await builderRef.set({
    pricing: {
      membersEnrolled: 2,
      earlyBirdPrice: 999
    },
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('  ✔ plans/builder_no_kit: pricing.membersEnrolled = 2, pricing.earlyBirdPrice = 999');

  // 2. plans/innovators
  const innovatorsRef = db.collection('plans').doc('innovators');
  await innovatorsRef.set({
    pricing: {
      membersEnrolled: 1,
      earlyBirdPrice: 399
    },
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('  ✔ plans/innovators: pricing.membersEnrolled = 1, pricing.earlyBirdPrice = 399');

  // 3. plans/learners
  const learnersRef = db.collection('plans').doc('learners');
  await learnersRef.set({
    pricing: {
      membersEnrolled: 1,
      earlyBirdPrice: 50
    },
    durationMonths: 3,
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('  ✔ plans/learners: pricing.membersEnrolled = 1, pricing.earlyBirdPrice = 50, durationMonths = 3');

  // 4. events/ev-gaia-revolution-webinar-2026 & evt_gaia_revolution_2026
  const gaiaRef1 = db.collection('events').doc('ev-gaia-revolution-webinar-2026');
  await gaiaRef1.set({
    seatsSold: 1,
    pricing: {
      seatsSold: 1
    },
    updatedAt: new Date().toISOString()
  }, { merge: true });

  const gaiaRef2 = db.collection('events').doc('evt_gaia_revolution_2026');
  await gaiaRef2.set({
    seatsSold: 1,
    pricing: {
      seatsSold: 1
    },
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('  ✔ events/ev-gaia-revolution-webinar-2026: seatsSold = 1, pricing.seatsSold = 1');

  // 5. events/ev-test-01
  const evTest01Ref = db.collection('events').doc('ev-test-01');
  await evTest01Ref.set({
    seatsSold: 4,
    pricing: {
      seatsSold: 4
    },
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('  ✔ events/ev-test-01: seatsSold = 4, pricing.seatsSold = 4');

  // 6. events/ev-test-gen
  const evTestGenRef = db.collection('events').doc('ev-test-gen');
  await evTestGenRef.set({
    seatsSold: 3,
    pricing: {
      seatsSold: 3
    },
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('  ✔ events/ev-test-gen: seatsSold = 3, pricing.seatsSold = 3');

  // ==========================================================================
  // PHASE 5: VERIFICATION & AFTER AUDIT
  // ==========================================================================
  console.log('\n🔎 [PHASE 5] Executing post-repair datastore verification...');

  const verifiedPurchases = await db.collection('purchases').get();
  console.log(`\n--- ALL ${verifiedPurchases.size} STANDARDIZED PURCHASES ---`);
  let allPurchasesValid = true;

  verifiedPurchases.forEach(d => {
    const data = d.data();
    const hasDocId = data.id === d.id;
    const hasUserId = Boolean(data.userId && data.userId.length > 0);
    const hasCustomer = Boolean(data.customer && data.customer.userId);
    const hasFinancials = Boolean(data.financials && typeof data.financials.amountPaid === 'number');

    if (!hasDocId || !hasUserId || !hasCustomer || !hasFinancials) {
      console.error(`  ❌ Purchase ${d.id} failed validation!`, { hasDocId, hasUserId, hasCustomer, hasFinancials });
      allPurchasesValid = false;
    } else {
      console.log(`  ✔ [${d.id}] user: ${data.userId} | type: ${data.itemType || 'unknown'} | amountPaid: ${data.financials.amountPaid} | customer: ${data.customer.name} (${data.customer.email})`);
    }
  });

  const verifiedEnrollments = await db.collectionGroup('enrollments').get();
  console.log(`\n--- VERIFIED ENROLLMENTS (${verifiedEnrollments.size}) ---`);
  verifiedEnrollments.forEach(en => {
    const data = en.data();
    console.log(`  ✔ ${en.ref.path} -> order: ${data.orderId}, user: ${data.userId}, amount: ${data.amount}, status: ${data.status}`);
  });

  const userAashish = (await db.collection('users').doc(AASHISH_UID).get()).data();
  console.log(`\n--- VERIFIED USER [${AASHISH_UID}] ---`);
  console.log('  purchasedPlans:', JSON.stringify(userAashish.purchasedPlans));
  console.log('  registeredEvents:', JSON.stringify(userAashish.registeredEvents));
  console.log('  activePlanDetails.planId:', userAashish.activePlanDetails?.planId);
  console.log('  activePlanDetails plans keys:', Object.keys(userAashish.activePlanDetails?.plans || {}));

  const userLead = (await db.collection('users').doc(LEAD_USER_UID).get()).data();
  console.log(`\n--- VERIFIED USER [${LEAD_USER_UID}] ---`);
  console.log('  purchasedPlans:', JSON.stringify(userLead.purchasedPlans));
  console.log('  registeredEvents:', JSON.stringify(userLead.registeredEvents));
  console.log('  activePlanDetails.planId:', userLead.activePlanDetails?.planId);
  console.log('  activePlanDetails.durationMonths:', userLead.activePlanDetails?.durationMonths);

  const planBuilder = (await db.collection('plans').doc('builder_no_kit').get()).data();
  const planInnovators = (await db.collection('plans').doc('innovators').get()).data();
  const planLearners = (await db.collection('plans').doc('learners').get()).data();
  console.log(`\n--- VERIFIED PLAN COUNTERS ---`);
  console.log(`  builder_no_kit: membersEnrolled = ${planBuilder.pricing.membersEnrolled}, earlyBirdPrice = ${planBuilder.pricing.earlyBirdPrice}`);
  console.log(`  innovators:     membersEnrolled = ${planInnovators.pricing.membersEnrolled}, earlyBirdPrice = ${planInnovators.pricing.earlyBirdPrice}`);
  console.log(`  learners:       membersEnrolled = ${planLearners.pricing.membersEnrolled}, earlyBirdPrice = ${planLearners.pricing.earlyBirdPrice}, durationMonths = ${planLearners.durationMonths}`);

  const eventGaia = (await db.collection('events').doc('ev-gaia-revolution-webinar-2026').get()).data();
  const event01 = (await db.collection('events').doc('ev-test-01').get()).data();
  const eventGen = (await db.collection('events').doc('ev-test-gen').get()).data();
  console.log(`\n--- VERIFIED EVENT COUNTERS ---`);
  console.log(`  ev-gaia-revolution-webinar-2026: seatsSold = ${eventGaia.seatsSold}, pricing.seatsSold = ${eventGaia.pricing?.seatsSold}`);
  console.log(`  ev-test-01:                     seatsSold = ${event01.seatsSold}, pricing.seatsSold = ${event01.pricing?.seatsSold}`);
  console.log(`  ev-test-gen:                     seatsSold = ${eventGen.seatsSold}, pricing.seatsSold = ${eventGen.pricing?.seatsSold}`);

  console.log('\n==============================================================================');
  if (allPurchasesValid && verifiedEnrollments.size === 4) {
    console.log('🎉 ALL DATASTORE REPAIRS & SUBCOLLECTION BACKFILLS COMPLETED SUCCESSFULLY!');
  } else {
    console.error('⚠️ Finished with warnings. Review logs above.');
  }
  console.log('==============================================================================\n');
}

consolidateAndRepairDatastore()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('FATAL ERROR DURING REPAIR:', err);
    process.exit(1);
  });
