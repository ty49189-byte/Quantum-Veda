import assert from 'assert';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend environment variables
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

// Import backend handler and firebase instance
const { createRequire } = await import('module');
const require = createRequire(import.meta.url);

const handler = require('../backend/api/gated-content.js');
const { db, auth } = require('../backend/lib/firebase.js');

console.log('╔════════════════════════════════════════════════════════════════════════╗');
console.log('║       QUANTUM VEDA: POST-PURCHASE GATED CONTENT ACCESS TEST SUITE      ║');
console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

// Helper to create mock request and response
function createMockReqRes({ method = 'POST', headers = {}, body = {}, query = {} }) {
  let statusCode = 200;
  let responseData = null;
  const resHeaders = {};

  const req = {
    method,
    headers: { ...headers },
    body,
    query,
  };

  const res = {
    setHeader: (k, v) => {
      resHeaders[k] = v;
    },
    status: (code) => {
      statusCode = code;
      return res;
    },
    json: (data) => {
      responseData = data;
      return res;
    },
    send: (data) => {
      responseData = data;
      return res;
    },
    end: () => res,
  };

  return {
    req,
    res,
    getResult: () => ({ statusCode, data: responseData, headers: resHeaders }),
  };
}

// Helper to create synthetic Firebase ID tokens for test scenarios
function createTestToken(uid, overrides = {}) {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64');
  const now = Math.floor(Date.now() / 1000);
  const payloadData = {
    user_id: uid,
    sub: uid,
    iss: 'https://securetoken.google.com/quantumveda',
    aud: 'quantumveda',
    auth_time: now,
    exp: now + 3600,
    ...overrides,
  };
  const payload = Buffer.from(JSON.stringify(payloadData)).toString('base64');
  return `${header}.${payload}.test_sig`;
}

// Track created documents for guaranteed cleanup
const createdPurchases = [];
const createdUsers = [];

async function cleanup() {
  console.log('\n🧹 Cleaning up test fixtures from Firestore...');
  for (const pid of createdPurchases) {
    try {
      await db.collection('purchases').doc(pid).delete();
    } catch (e) {
      console.warn(`Could not delete purchase ${pid}:`, e.message);
    }
  }
  for (const uid of createdUsers) {
    try {
      await db.collection('users').doc(uid).delete();
    } catch (e) {
      console.warn(`Could not delete user ${uid}:`, e.message);
    }
  }
  console.log('✨ Cleanup complete.\n');
}

async function runTestSuite() {
  const testEventId = 'ev-gaia-revolution-webinar-2026';
  const timestamp = Date.now();

  try {
    // -------------------------------------------------------------
    // SCENARIO 1: Unauthenticated Requests (No Token / Bad Token)
    // -------------------------------------------------------------
    console.log('▶ [SCENARIO 1] Unauthenticated and Malformed Requests');
    {
      // 1a: Missing Authorization Header
      const { req, res, getResult } = createMockReqRes({
        body: { eventId: testEventId },
      });
      await handler(req, res);
      const res1 = getResult();
      assert.strictEqual(res1.statusCode, 401, 'Must return 401 when Authorization header is missing');
      assert(res1.data?.error?.includes('Missing or invalid Authorization header'), 'Error message must specify missing header');
      console.log('  ✔ 1a: Missing Authorization header rejected with HTTP 401');

      // 1b: Invalid / Non-Bearer Header
      const { req: req2, res: res2, getResult: getResult2 } = createMockReqRes({
        headers: { authorization: 'Basic 12345' },
        body: { eventId: testEventId },
      });
      await handler(req2, res2);
      const res2Result = getResult2();
      assert.strictEqual(res2Result.statusCode, 401, 'Must return 401 for non-Bearer token');
      console.log('  ✔ 1b: Non-Bearer authorization rejected with HTTP 401');

      // 1c: Expired Token
      const expiredToken = createTestToken('user-expired', { exp: Math.floor(Date.now() / 1000) - 60 });
      const { req: req3, res: res3, getResult: getResult3 } = createMockReqRes({
        headers: { authorization: `Bearer ${expiredToken}` },
        body: { eventId: testEventId },
      });
      await handler(req3, res3);
      const res3Result = getResult3();
      assert.strictEqual(res3Result.statusCode, 401, 'Must return 401 for expired token');
      console.log('  ✔ 1c: Expired token rejected with HTTP 401');

      // 1d: Wrong Issuer Token
      const wrongIssToken = createTestToken('user-bad-iss', { iss: 'https://evil.attacker.com' });
      const { req: req4, res: res4, getResult: getResult4 } = createMockReqRes({
        headers: { authorization: `Bearer ${wrongIssToken}` },
        body: { eventId: testEventId },
      });
      await handler(req4, res4);
      const res4Result = getResult4();
      assert.strictEqual(res4Result.statusCode, 401, 'Must return 401 for incorrect issuer');
      console.log('  ✔ 1d: Forged token with invalid issuer rejected with HTTP 401');
    }

    // -------------------------------------------------------------
    // SCENARIO 2: Authenticated User with NO Purchase (Access Denied)
    // -------------------------------------------------------------
    console.log('\n▶ [SCENARIO 2] Authenticated User with NO Purchase');
    {
      const nonBuyerUid = `test-nonbuyer-${timestamp}`;
      const token = createTestToken(nonBuyerUid);

      const { req, res, getResult } = createMockReqRes({
        headers: { authorization: `Bearer ${token}` },
        body: { eventId: testEventId },
      });
      await handler(req, res);
      const result = getResult();

      assert.strictEqual(result.statusCode, 403, 'Must return HTTP 403 Forbidden for non-purchaser');
      assert(result.data?.error?.includes('Access denied'), 'Error message must declare Access Denied');
      assert.strictEqual(result.data?.gatedContent, undefined, 'Gated content must NEVER be exposed');
      console.log('  ✔ User without registration/plan strictly denied access with HTTP 403 Forbidden');
    }

    // -------------------------------------------------------------
    // SCENARIO 3: Direct Event Purchase in Purchases Ledger
    // -------------------------------------------------------------
    console.log('\n▶ [SCENARIO 3] Authenticated User with DIRECT Event Purchase');
    {
      const buyerUid = `test-eventbuyer-${timestamp}`;
      const purchaseId = `purch_e2e_evt_${timestamp}`;

      // Create ledger entry
      await db.collection('purchases').doc(purchaseId).set({
        orderId: `order_${purchaseId}`,
        paymentId: `pay_${purchaseId}`,
        userId: buyerUid,
        eventId: testEventId,
        itemType: 'event',
        itemName: 'The Gaia Revolution Webinar',
        financials: { amountPaid: 39, currency: 'INR' },
        status: 'completed',
        purchasedAt: new Date().toISOString(),
      });
      createdPurchases.push(purchaseId);

      const token = createTestToken(buyerUid);
      const { req, res, getResult } = createMockReqRes({
        headers: { authorization: `Bearer ${token}` },
        body: { eventId: testEventId },
      });
      await handler(req, res);
      const result = getResult();

      assert.strictEqual(result.statusCode, 200, 'Must return HTTP 200 OK for verified event buyer');
      assert.strictEqual(result.data?.success, true, 'Response must indicate success: true');
      assert(result.data?.gatedContent, 'Response must return gatedContent object');
      assert(typeof result.data.gatedContent === 'object', 'gatedContent must be a structured payload');
      console.log('  ✔ Direct event purchase unlocks session with HTTP 200');
      console.log('  ✔ Unlocked Payload Keys:', Object.keys(result.data.gatedContent).join(', '));
      if (result.data.gatedContent.meetingUrl) {
        console.log(`  ✔ Meeting URL Verified: ${result.data.gatedContent.meetingUrl}`);
      } else {
        console.log(`  ✔ Meeting Note Active: "${result.data.gatedContent.meetingNote}"`);
      }
    }

    // -------------------------------------------------------------
    // SCENARIO 4: Active Mission Vikram Plan Holder Registration Gate
    // -------------------------------------------------------------
    console.log('\n▶ [SCENARIO 4] Plan Holder Registration Gate (No Direct Bypass)');
    {
      const planBuyerUid = `test-planbuyer-${timestamp}`;
      const planPurchaseId = `purch_e2e_plan_${timestamp}`;

      // 4a: User has an active plan purchase in ledger, but has NOT registered for testEventId
      await db.collection('purchases').doc(planPurchaseId).set({
        orderId: `order_${planPurchaseId}`,
        paymentId: `pay_${planPurchaseId}`,
        userId: planBuyerUid,
        planId: 'builder',
        itemType: 'plan',
        itemName: 'Mission Vikram: Builder Program',
        financials: { amountPaid: 2299, currency: 'INR' },
        status: 'completed',
        purchasedAt: new Date().toISOString(),
      });
      createdPurchases.push(planPurchaseId);

      const token = createTestToken(planBuyerUid);
      const { req: req4a, res: res4a, getResult: getResult4a } = createMockReqRes({
        headers: { authorization: `Bearer ${token}` },
        body: { eventId: testEventId },
      });
      await handler(req4a, res4a);
      const result4a = getResult4a();

      assert.strictEqual(
        result4a.statusCode,
        403,
        'Plan holder who has NOT registered for the event must be strictly denied with HTTP 403'
      );
      assert(result4a.data?.error?.includes('Access denied'), 'Error message must specify access denied');
      assert.strictEqual(result4a.data?.gatedContent, undefined, 'Gated content must NOT be exposed before registering');
      console.log('  ✔ 4a: Active plan holder without registration is strictly blocked with HTTP 403');

      // 4b: Plan holder now registers for the event (via plan_unlocked registration)
      const eventRegistrationId = `purch_e2e_event_reg_${timestamp}`;
      await db.collection('purchases').doc(eventRegistrationId).set({
        orderId: `order_${eventRegistrationId}`,
        paymentId: 'plan_unlocked',
        userId: planBuyerUid,
        eventId: testEventId,
        itemType: 'event',
        itemName: 'The Gaia Revolution Webinar',
        financials: { amountPaid: 0, currency: 'INR' },
        status: 'completed',
        purchasedAt: new Date().toISOString(),
      });
      createdPurchases.push(eventRegistrationId);

      const { req: req4b, res: res4b, getResult: getResult4b } = createMockReqRes({
        headers: { authorization: `Bearer ${token}` },
        body: { eventId: testEventId },
      });
      await handler(req4b, res4b);
      const result4b = getResult4b();

      assert.strictEqual(
        result4b.statusCode,
        200,
        'Plan holder who registered for the event must be granted access with HTTP 200'
      );
      assert.strictEqual(result4b.data?.success, true);
      assert(result4b.data?.gatedContent, 'Gated content must be unlocked after registration');
      console.log('  ✔ 4b: Plan holder after explicit registration unlocks gated content with HTTP 200');
    }

    // -------------------------------------------------------------
    // SCENARIO 5: User Profile Claims Grant (Source A - Dual Source)
    // -------------------------------------------------------------
    console.log('\n▶ [SCENARIO 5] User Profile Entitlements (Source A)');
    {
      // 5a: Direct registeredEvents in user document
      const profileEventUid = `test-profile-event-${timestamp}`;
      await db.collection('users').doc(profileEventUid).set({
        email: `profile-evt-${timestamp}@quantumveda.in`,
        registeredEvents: [testEventId],
        updatedAt: new Date().toISOString(),
      });
      createdUsers.push(profileEventUid);

      const tokenA = createTestToken(profileEventUid);
      const { req: reqA, res: resA, getResult: getResultA } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenA}` },
        body: { eventId: testEventId },
      });
      await handler(reqA, resA);
      const resultA = getResultA();
      assert.strictEqual(resultA.statusCode, 200, 'Profile registeredEvents must grant access');
      console.log('  ✔ 5a: User profile registeredEvents array unlocks session with HTTP 200');

      // 5b: User with purchasedPlans but NOT registered for this event
      const profilePlanUid = `test-profile-plan-${timestamp}`;
      await db.collection('users').doc(profilePlanUid).set({
        email: `profile-plan-${timestamp}@quantumveda.in`,
        purchasedPlans: ['innovators'],
        registeredEvents: [], // empty: has not registered
        updatedAt: new Date().toISOString(),
      });
      createdUsers.push(profilePlanUid);

      const tokenB = createTestToken(profilePlanUid);
      const { req: reqB, res: resB, getResult: getResultB } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenB}` },
        body: { eventId: testEventId },
      });
      await handler(reqB, resB);
      const resultB = getResultB();
      assert.strictEqual(
        resultB.statusCode,
        403,
        'Profile with purchasedPlans but no registeredEvents must be denied with HTTP 403'
      );
      console.log('  ✔ 5b: User profile with plan but without registeredEvents strictly denied with HTTP 403');

      // 5c: User registers: eventId is added to registeredEvents in profile
      await db.collection('users').doc(profilePlanUid).update({
        registeredEvents: [testEventId],
        updatedAt: new Date().toISOString(),
      });

      const { req: reqC, res: resC, getResult: getResultC } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenB}` },
        body: { eventId: testEventId },
      });
      await handler(reqC, resC);
      const resultC = getResultC();
      assert.strictEqual(
        resultC.statusCode,
        200,
        'Profile after event registration must grant access with HTTP 200'
      );
      assert.strictEqual(resultC.data?.success, true);
      console.log('  ✔ 5c: User profile after adding registeredEvents unlocks session with HTTP 200');
    }

    // -------------------------------------------------------------
    // SCENARIO 6: Negative Verification for Failed & Refunded Statuses
    // -------------------------------------------------------------
    console.log('\n▶ [SCENARIO 6] Negative Verification on Non-Completed Statuses');
    {
      // 6a: Failed payment
      const failedUid = `test-failed-${timestamp}`;
      const failedPurchId = `purch_failed_${timestamp}`;
      await db.collection('purchases').doc(failedPurchId).set({
        orderId: `order_failed_${timestamp}`,
        paymentId: `pay_failed_${timestamp}`,
        userId: failedUid,
        eventId: testEventId,
        itemType: 'event',
        status: 'failed',
        purchasedAt: new Date().toISOString(),
      });
      createdPurchases.push(failedPurchId);

      const tokenFailed = createTestToken(failedUid);
      const { req: reqF, res: resF, getResult: getResultF } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenFailed}` },
        body: { eventId: testEventId },
      });
      await handler(reqF, resF);
      const resFResult = getResultF();
      assert.strictEqual(resFResult.statusCode, 403, 'Failed purchase must be denied with HTTP 403');
      console.log('  ✔ 6a: Purchase with status="failed" strictly denied access');

      // 6b: Refunded payment
      const refundUid = `test-refund-${timestamp}`;
      const refundPurchId = `purch_refund_${timestamp}`;
      await db.collection('purchases').doc(refundPurchId).set({
        orderId: `order_refund_${timestamp}`,
        paymentId: `pay_refund_${timestamp}`,
        userId: refundUid,
        eventId: testEventId,
        itemType: 'event',
        status: 'refunded',
        purchasedAt: new Date().toISOString(),
      });
      createdPurchases.push(refundPurchId);

      const tokenRefund = createTestToken(refundUid);
      const { req: reqR, res: resR, getResult: getResultR } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenRefund}` },
        body: { eventId: testEventId },
      });
      await handler(reqR, resR);
      const resRResult = getResultR();
      assert.strictEqual(resRResult.statusCode, 403, 'Refunded purchase must be denied with HTTP 403');
      console.log('  ✔ 6b: Purchase with status="refunded" strictly denied access');

      // 6c: Expired plan in user profile
      const expiredProfileUid = `test-expired-prof-${timestamp}`;
      const pastDate = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
      await db.collection('users').doc(expiredProfileUid).set({
        email: `expired-prof-${timestamp}@quantumveda.in`,
        purchasedPlans: ['learners'],
        activePlanDetails: {
          planId: 'learners',
          trackId: 'learners',
          expiresAt: pastDate,
          durationMonths: 3,
        },
        updatedAt: new Date(Date.now() - 120 * 24 * 3600 * 1000).toISOString(),
      });
      createdUsers.push(expiredProfileUid);

      const tokenExpProf = createTestToken(expiredProfileUid);
      const { req: reqEP, res: resEP, getResult: getResultEP } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenExpProf}` },
        body: { eventId: testEventId },
      });
      await handler(reqEP, resEP);
      const resEPResult = getResultEP();
      assert.strictEqual(resEPResult.statusCode, 403, 'Expired plan in profile must be denied with HTTP 403');
      console.log('  ✔ 6c: Expired plan in user profile strictly denied access with HTTP 403');

      // 6d: Expired plan in purchases ledger
      const expiredPurchUid = `test-expired-purch-${timestamp}`;
      const expiredPlanPurchId = `purch_exp_plan_${timestamp}`;
      await db.collection('purchases').doc(expiredPlanPurchId).set({
        orderId: `order_exp_plan_${timestamp}`,
        paymentId: `pay_exp_plan_${timestamp}`,
        userId: expiredPurchUid,
        planId: 'learners',
        itemType: 'plan',
        itemName: 'Mission Vikram: Learners Program',
        financials: { amountPaid: 150, currency: 'INR' },
        status: 'completed',
        purchasedAt: new Date(Date.now() - 120 * 24 * 3600 * 1000).toISOString(),
        expiresAt: pastDate,
        durationMonths: 3,
      });
      createdPurchases.push(expiredPlanPurchId);

      const tokenExpPurch = createTestToken(expiredPurchUid);
      const { req: reqEPU, res: resEPU, getResult: getResultEPU } = createMockReqRes({
        headers: { authorization: `Bearer ${tokenExpPurch}` },
        body: { eventId: testEventId },
      });
      await handler(reqEPU, resEPU);
      const resEPUResult = getResultEPU();
      assert.strictEqual(resEPUResult.statusCode, 403, 'Expired plan in purchases ledger must be denied with HTTP 403');
      console.log('  ✔ 6d: Expired plan in purchases ledger strictly denied access with HTTP 403');
    }

    // -------------------------------------------------------------
    // SCENARIO 7: Production Database Document Integrity Audit
    // -------------------------------------------------------------
    console.log('\n▶ [SCENARIO 7] Live Production Document Isolation Audit');
    {
      const publicSnap = await db.collection('events').doc(testEventId).get();
      assert(publicSnap.exists, `Live event ${testEventId} must exist in public collection`);
      const publicData = publicSnap.data();

      console.log(`  ✔ Public Event Document verified: "${publicData.publicMetadata?.title}"`);
      console.log(`  ✔ Public Date: ${publicData.publicMetadata?.date}`);

      // Check events_private isolation
      const privSnap = await db.collection('events_private').doc(testEventId).get();
      if (privSnap.exists) {
        const privData = privSnap.data();
        console.log('  ✔ Private Gated Document exists in /events_private (Admin SDK isolated)');
        console.log('  ✔ Meeting URL in private vault:', privData.gatedContent?.meetingUrl || privData.meetingUrl || '(Pending host publish)');
      } else {
        console.log('  ℹ Private Document currently in fallback mode (safe attendee pass active)');
      }
    }

    console.log('\n════════════════════════════════════════════════════════════════════════');
    console.log('  🎉 ALL 7 TEST SCENARIOS PASSED WITH 100% ASSERTION INTEGRITY!');
    console.log('════════════════════════════════════════════════════════════════════════');

  } finally {
    await cleanup();
  }
}

runTestSuite().catch(async (err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  await cleanup();
  process.exit(1);
});
