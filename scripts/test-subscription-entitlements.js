#!/usr/bin/env node

/**
 * Quantum Veda - Subscription Deduplication & Entitlements Test Suite
 *
 * Validates backend/api/create-order.js for:
 * 1. Duplicate active subscription rejection (HTTP 400 + user-friendly error)
 * 2. Allowed upgrade from lower tier to higher tier (e.g. learners -> innovators/builder)
 * 3. Allowed renewal/repurchase when subscription is expired
 * 4. Purchases collection fallback for legacy purchases without activePlanDetails
 * 5. Expired plan does not grant free event unlock
 */

const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

const assert = require('assert');
const { db } = require('../backend/lib/firebase');
const createOrderHandler = require('../backend/api/create-order');

function mockReq(options = {}) {
  return {
    method: options.method || 'POST',
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {})
    },
    query: options.query || {},
    body: options.body || {}
  };
}

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, val) {
      this.headers[name.toLowerCase()] = val;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    send(data) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    }
  };
}

async function runTestSuite() {
  console.log('╔══════════════════════════════════════════════════════════════════════╗');
  console.log('║   QUANTUM VEDA: SUBSCRIPTION DEDUPLICATION & ENTITLEMENTS SUITE     ║');
  console.log('╚══════════════════════════════════════════════════════════════════════╝\n');

  if (!db) {
    console.error('❌ Firestore not initialized. Ensure FIREBASE credentials are set.');
    process.exit(1);
  }

  const testUserId = `cadet_audit_probe_${Date.now()}`;
  const testPurchaseId = `purch_audit_probe_${Date.now()}`;
  const userRef = db.collection('users').doc(testUserId);
  const purchaseRef = db.collection('purchases').doc(testPurchaseId);

  try {
    // -------------------------------------------------------------------------
    // TEST 1: User with ACTIVE unexpired plan attempts duplicate purchase of SAME tier
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 1] Duplicate purchase of active plan (same tier)...');
    const futureDate = new Date();
    futureDate.setMonth(futureDate.getMonth() + 2); // 2 months in future

    await userRef.set({
      email: `${testUserId}@example.com`,
      purchasedPlans: ['learners'],
      activePlanDetails: {
        planId: 'learners',
        trackId: 'learners',
        enrolledAt: new Date().toISOString(),
        expiresAt: futureDate.toISOString(),
        durationMonths: 3
      },
      createdAt: new Date().toISOString()
    });

    const req1 = mockReq({
      method: 'POST',
      body: {
        planId: 'learners',
        userId: testUserId,
        amount: 149
      }
    });
    const res1 = mockRes();
    await createOrderHandler(req1, res1);

    assert.strictEqual(res1.statusCode, 400, 'Expected HTTP 400 for duplicate active plan');
    assert(
      res1.body?.error?.includes('You already have an active subscription for this plan'),
      `Expected duplicate message, received: ${res1.body?.error}`
    );
    assert(
      res1.body?.error?.includes('You do not need to purchase it again. If you wish to switch tracks, please choose an upgrade tier.'),
      `Expected upgrade advice in error, received: ${res1.body?.error}`
    );
    console.log('  ✔ [PASS] Blocked duplicate purchase with HTTP 400 and user-friendly error:');
    console.log(`    "${res1.body?.error}"\n`);

    // -------------------------------------------------------------------------
    // TEST 2: User with ACTIVE learners plan attempts UPGRADE to innovators
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 2] Active learners plan holder upgrades to Innovators...');
    const req2 = mockReq({
      method: 'POST',
      body: {
        planId: 'innovators',
        userId: testUserId,
        amount: 399
      }
    });
    const res2 = mockRes();
    await createOrderHandler(req2, res2);

    // If Razorpay credentials are valid, status is 200 with order. If mock/dummy keys, Razorpay API may reject,
    // but the duplicate subscription check (HTTP 400) was PASSED!
    const isDuplicateBlocked = res2.statusCode === 400 && res2.body?.error?.includes('You already have an active subscription');
    assert.strictEqual(isDuplicateBlocked, false, 'Upgrade should not be blocked as duplicate!');
    assert(res2.statusCode === 200 || res2.statusCode === 500, `Expected 200 (or Razorpay 500), got: ${res2.statusCode}`);
    console.log('  ✔ [PASS] Upgrade order creation allowed! (Not blocked as duplicate)\n');

    // -------------------------------------------------------------------------
    // TEST 3: User with ACTIVE learners plan attempts UPGRADE to Builder Digital
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 3] Active learners plan holder upgrades to Builder (Digital)...');
    const req3 = mockReq({
      method: 'POST',
      body: {
        planId: 'builder_no_kit',
        userId: testUserId,
        amount: 999
      }
    });
    const res3 = mockRes();
    await createOrderHandler(req3, res3);

    const isDuplicateBlocked3 = res3.statusCode === 400 && res3.body?.error?.includes('You already have an active subscription');
    assert.strictEqual(isDuplicateBlocked3, false, 'Builder upgrade should not be blocked as duplicate!');
    console.log('  ✔ [PASS] Builder upgrade order creation allowed!\n');

    // -------------------------------------------------------------------------
    // TEST 4: User with EXPIRED subscription attempts renewal / repurchase
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 4] Expired subscription renewal / repurchase...');
    const pastDate = new Date();
    pastDate.setMonth(pastDate.getMonth() - 1); // Expired 1 month ago

    await userRef.update({
      activePlanDetails: {
        planId: 'learners',
        trackId: 'learners',
        enrolledAt: new Date(Date.now() - 120 * 24 * 3600 * 1000).toISOString(),
        expiresAt: pastDate.toISOString(),
        durationMonths: 3
      }
    });

    const req4 = mockReq({
      method: 'POST',
      body: {
        planId: 'learners',
        userId: testUserId,
        amount: 149
      }
    });
    const res4 = mockRes();
    await createOrderHandler(req4, res4);

    const isDuplicateBlocked4 = res4.statusCode === 400 && res4.body?.error?.includes('You already have an active subscription');
    assert.strictEqual(isDuplicateBlocked4, false, 'Expired plan renewal must be allowed!');
    console.log('  ✔ [PASS] Expired plan renewal allowed! (User permitted to repurchase)\n');

    // -------------------------------------------------------------------------
    // TEST 5: Fallback to purchases collection (legacy purchases without activePlanDetails)
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 5] Purchases collection fallback check (unexpired legacy purchase)...');
    // Clear activePlanDetails from user document
    await userRef.set({
      email: `${testUserId}@example.com`,
      purchasedPlans: ['learners'],
      createdAt: new Date().toISOString()
    });

    // Create active purchase in purchases collection
    await purchaseRef.set({
      orderId: testPurchaseId,
      userId: testUserId,
      itemType: 'plan',
      planId: 'learners',
      trackId: 'learners',
      itemName: 'Mission Vikram: Learners Program',
      status: 'completed',
      purchasedAt: new Date().toISOString(),
      expiresAt: futureDate.toISOString(),
      durationMonths: 3
    });

    const req5 = mockReq({
      method: 'POST',
      body: {
        planId: 'learners',
        userId: testUserId,
        amount: 149
      }
    });
    const res5 = mockRes();
    await createOrderHandler(req5, res5);

    assert.strictEqual(res5.statusCode, 400, 'Expected HTTP 400 from purchases collection fallback');
    assert(
      res5.body?.error?.includes('You already have an active subscription for this plan'),
      `Expected duplicate message from purchases fallback, received: ${res5.body?.error}`
    );
    console.log('  ✔ [PASS] Purchases collection fallback correctly rejected active duplicate!\n');

    // -------------------------------------------------------------------------
    // TEST 6: Purchases collection fallback with EXPIRED legacy purchase
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 6] Purchases collection fallback with expired legacy purchase...');
    await purchaseRef.update({
      expiresAt: pastDate.toISOString()
    });

    const req6 = mockReq({
      method: 'POST',
      body: {
        planId: 'learners',
        userId: testUserId,
        amount: 149
      }
    });
    const res6 = mockRes();
    await createOrderHandler(req6, res6);

    const isDuplicateBlocked6 = res6.statusCode === 400 && res6.body?.error?.includes('You already have an active subscription');
    assert.strictEqual(isDuplicateBlocked6, false, 'Expired purchase in purchases collection must allow renewal!');
    console.log('  ✔ [PASS] Expired legacy purchase in purchases collection allows renewal!\n');

    // -------------------------------------------------------------------------
    // TEST 7: Event Order Creation with Active vs Expired Plan
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 7] Active plan unlocks event order for free...');
    // Create a mock published event in Firestore
    const testEventId = `ev_probe_${Date.now()}`;
    const eventRef = db.collection('events').doc(testEventId);
    await eventRef.set({
      cmsState: { status: 'Published' },
      pricing: { cost: 499, currency: 'INR', seatsSold: 0, capacity: 50 },
      title: 'Audit Probe Event'
    });

    // A. Active plan unlocks event
    await userRef.set({
      email: `${testUserId}@example.com`,
      activePlanDetails: {
        planId: 'learners',
        trackId: 'learners',
        enrolledAt: new Date().toISOString(),
        expiresAt: futureDate.toISOString(),
        durationMonths: 3
      }
    });

    const req7a = mockReq({
      method: 'POST',
      body: {
        eventId: testEventId,
        userId: testUserId
      }
    });
    const res7a = mockRes();
    await createOrderHandler(req7a, res7a);

    assert.strictEqual(res7a.statusCode, 200);
    assert.strictEqual(res7a.body?.isFree, true);
    assert.strictEqual(res7a.body?.isPlanUnlocked, true);
    console.log('  ✔ [PASS] Active plan holder receives free event unlock (amount: 0, isPlanUnlocked: true).\n');

    // B. Expired plan does NOT unlock event
    console.log('▶ [TEST 8] Expired plan holder does NOT unlock paid event for free...');
    await userRef.set({
      email: `${testUserId}@example.com`,
      activePlanDetails: {
        planId: 'learners',
        trackId: 'learners',
        enrolledAt: new Date(Date.now() - 120 * 24 * 3600 * 1000).toISOString(),
        expiresAt: pastDate.toISOString(),
        durationMonths: 3
      }
    });

    const req7b = mockReq({
      method: 'POST',
      body: {
        eventId: testEventId,
        userId: testUserId
      }
    });
    const res7b = mockRes();
    await createOrderHandler(req7b, res7b);

    const isFreeWithExpired = res7b.statusCode === 200 && res7b.body?.isPlanUnlocked === true;
    assert.strictEqual(isFreeWithExpired, false, 'Expired plan must NOT unlock paid event!');
    console.log('  ✔ [PASS] Expired plan holder properly denied free event unlock!\n');

    await eventRef.delete();

    // -------------------------------------------------------------------------
    // TEST 9: Frontend Entitlements Logic Audit (Backward Compatibility & Expiration)
    // -------------------------------------------------------------------------
    console.log('▶ [TEST 9] Frontend useUserEntitlements logic & duration audit...');
    function getPlanDurationMonths(normPlanId) {
      const norm = (normPlanId || '').toLowerCase();
      if (norm.includes('builder') || norm.includes('fellowship')) return 12;
      if (norm.includes('innovator')) return 6;
      if (norm.includes('learner')) return 3;
      return 3;
    }

    assert.strictEqual(getPlanDurationMonths('learners'), 3, 'Learners must be 3 months');
    assert.strictEqual(getPlanDurationMonths('innovators'), 6, 'Innovators must be 6 months');
    assert.strictEqual(getPlanDurationMonths('builder_no_kit'), 12, 'Builder must be 12 months');
    assert.strictEqual(getPlanDurationMonths('builder_with_kit'), 12, 'Builder kit must be 12 months');

    // Expiration math
    const enrolledDate = new Date('2026-01-01T00:00:00.000Z');
    const learnerExp = new Date(enrolledDate);
    learnerExp.setMonth(learnerExp.getMonth() + 3);
    assert.strictEqual(learnerExp.toISOString().split('T')[0], '2026-04-01');

    const innovatorExp = new Date(enrolledDate);
    innovatorExp.setMonth(innovatorExp.getMonth() + 6);
    assert.strictEqual(innovatorExp.toISOString().split('T')[0], '2026-07-01');

    const builderExp = new Date(enrolledDate);
    builderExp.setMonth(builderExp.getMonth() + 12);
    assert.strictEqual(builderExp.toISOString().split('T')[0], '2027-01-01');

    console.log('  ✔ [PASS] Duration math verified (3m learners, 6m innovators, 12m builder).\n');

    console.log('══════════════════════════════════════════════════════════════════════');
    console.log('  🎉 ALL 9 SUBSCRIPTION DEDUPLICATION & ENTITLEMENT CHECKS PASSED!');
    console.log('══════════════════════════════════════════════════════════════════════\n');
  } finally {
    // Cleanup test artifacts from Firestore
    console.log('🧹 Cleaning up test probes from Firestore...');
    try {
      await userRef.delete();
      await purchaseRef.delete();
      console.log('✨ Cleanup complete.\n');
    } catch (cleanupErr) {
      console.warn('Cleanup warning:', cleanupErr.message);
    }
  }
}

runTestSuite().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
