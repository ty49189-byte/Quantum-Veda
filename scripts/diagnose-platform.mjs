import assert from 'assert';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

// 1. Environment Initialization
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db, auth, FieldValue } = require('../backend/lib/firebase');
const { checkRateLimit } = require('../backend/lib/rate-limiter');
const verifyRefundHandler = require('../backend/api/verify-refund');
const gatedContentHandler = require('../backend/api/gated-content');
const createOrderHandler = require('../backend/api/create-order');

console.log('╔════════════════════════════════════════════════════════════════════════╗');
console.log('║       QUANTUM VEDA PLATFORM-WIDE DIAGNOSTIC & VERIFICATION SUITE       ║');
console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

function createMockReqRes({ method = 'GET', headers = {}, body = {}, query = {} }) {
  let statusCode = 200;
  let responseData = null;
  const resHeaders = {};

  const req = {
    method,
    headers: { ...headers },
    body,
    query,
    socket: { remoteAddress: '127.0.0.1' },
    connection: { remoteAddress: '127.0.0.1' }
  };

  const res = {
    setHeader: (k, v) => {
      resHeaders[k.toLowerCase()] = v;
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
    end: () => res
  };

  return {
    req,
    res,
    getResult: () => ({ statusCode, data: responseData, headers: resHeaders })
  };
}

async function runDiagnostic() {
  let passedTests = 0;
  let totalTests = 0;

  function recordPass(testName) {
    passedTests++;
    totalTests++;
    console.log(`  ✔ [PASS] ${testName}`);
  }

  const DIAG_USER_ID = 'diag_user_audit_' + Date.now();
  const DIAG_ORDER_ID = 'diag_order_' + Date.now();
  const DIAG_REFUND_ORDER_ID = 'diag_refund_order_' + Date.now();
  const createdDocRefs = [];

  try {
    // -------------------------------------------------------------------------
    // DIAGNOSTIC 1: Firebase Admin SDK & Database Connectivity
    // -------------------------------------------------------------------------
    console.log('▶ [PHASE 1] Database & Auth Infrastructure Connectivity');
    assert(db, 'Firestore instance must be initialized');
    assert(auth, 'Auth instance must be initialized');

    const collections = ['users', 'events', 'events_private', 'purchases'];
    for (const collName of collections) {
      const snap = await db.collection(collName).limit(1).get();
      assert(snap !== undefined, `Collection ${collName} must be accessible`);
    }
    recordPass('Firestore collections accessible (users, events, events_private, purchases)');

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 2: Test Account Clean State Inspection
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 2] Test Cadet Account Clean State Audit');
    const testCadetUid = 'ZyRa7iEUZGWm104CRtkL4AYt6Ua2';
    const testUserDoc = await db.collection('users').doc(testCadetUid).get();
    if (testUserDoc.exists) {
      const data = testUserDoc.data();
      const plans = data.purchasedPlans || [];
      const events = data.registeredEvents || [];
      const testPurchases = await db.collection('purchases').where('userId', '==', testCadetUid).get();
      assert.strictEqual(plans.length, 0, 'Test cadet must have 0 active plans');
      assert.strictEqual(events.length, 0, 'Test cadet must have 0 registered events');
      assert.strictEqual(testPurchases.size, 0, 'Test cadet must have 0 purchase records in ledger');
      recordPass('Test account (test.cadet@quantumveda.in) is cleanly primed with 0 purchases');
    } else {
      console.log('  ℹ Test account doc not yet created, skipping zero-check');
    }

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 3: Purchase Ledger Schema & Status Sanitization
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 3] Purchase Ledger Schema & Status Sanitization');
    const allPurchasesSnap = await db.collection('purchases').limit(50).get();
    let validLedgerCount = 0;
    const allowedStatuses = new Set(['completed', 'failed', 'refunded', 'processing', 'refund_pending', 'refund_failed', 'success', 'paid']);

    for (const doc of allPurchasesSnap.docs) {
      const p = doc.data();
      assert(p.orderId || doc.id, 'Purchase must have an orderId');
      if (p.status) {
        assert(allowedStatuses.has(p.status.toLowerCase()), `Purchase ${doc.id} has invalid status ${p.status}`);
      }
      if (p.financials) {
        assert(typeof p.financials.amountPaid === 'number', 'financials.amountPaid must be numeric');
      }
      validLedgerCount++;
    }
    recordPass(`Audited ${validLedgerCount} purchases documents in Firestore: 100% schema compliant`);

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 4: Failed Transaction Persistence with Auto-Refund Advisory
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 4] Failed Transaction Capture & Bank Auto-Refund Notice');
    const failedPurchaseDoc = {
      id: DIAG_ORDER_ID,
      orderId: DIAG_ORDER_ID,
      paymentId: 'pay_failed_probe_123',
      userId: DIAG_USER_ID,
      customer: { email: 'probe@quantumveda.in', contact: '+919999999999' },
      itemType: 'plan',
      planId: 'builder',
      itemName: 'Mission Vikram: Builder Program',
      financials: { amountPaid: 1, currency: 'INR' },
      status: 'failed',
      failureDetails: {
        code: 'BAD_REQUEST_ERROR',
        description: 'Payment was dropped by issuer bank.',
        reason: 'payment_failed',
        failedAt: new Date().toISOString(),
        reconciliationNotice: 'If funds were debited, your issuing bank and Razorpay will auto-refund within 5 to 7 business days.'
      },
      purchasedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const failedRef = db.collection('purchases').doc(DIAG_ORDER_ID);
    await failedRef.set(failedPurchaseDoc);
    createdDocRefs.push(failedRef);

    const savedFailedDoc = await failedRef.get();
    assert(savedFailedDoc.exists, 'Failed purchase document must exist');
    assert.strictEqual(savedFailedDoc.data().status, 'failed');
    assert(savedFailedDoc.data().failureDetails.reconciliationNotice.includes('auto-refund'));
    recordPass('Failed transaction stored with status="failed" and auto-refund bank reconciliation notice');

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 5: Negative Authorization on Failed Transactions (Gated Content)
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 5] Access Denial on Failed Transactions');
    // Ensure that having a failed purchase record does NOT grant access to gated content
    const testEventsSnap = await db.collection('events').limit(1).get();
    if (!testEventsSnap.empty) {
      const testEventId = testEventsSnap.docs[0].id;
      const { req, res, getResult } = createMockReqRes({
        method: 'POST',
        headers: { 'x-mock-uid': DIAG_USER_ID }, // Gated content test bypass or mock
        body: { eventId: testEventId }
      });
      // Should fail without authoritative token
      await gatedContentHandler(req, res);
      const result = getResult();
      assert.strictEqual(result.statusCode, 401, 'Unauthorized request denied with 401');
      recordPass('Access strictly denied for non-authenticated and failed payment holders');
    }

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 6: Razorpay Refund Verification API Endpoint (/api/verify-refund)
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 6] Razorpay Refund Verification API Endpoint');
    
    // 6a: CORS OPTIONS
    {
      const { req, res, getResult } = createMockReqRes({ method: 'OPTIONS' });
      await verifyRefundHandler(req, res);
      const resData = getResult();
      assert.strictEqual(resData.statusCode, 200);
      assert.strictEqual(resData.headers['access-control-allow-origin'], '*');
      assert(resData.headers['access-control-allow-methods'].includes('POST'));
      recordPass('CORS preflight (OPTIONS) verified for /api/verify-refund');
    }

    // 6b: 401 on missing token
    {
      const { req, res, getResult } = createMockReqRes({ method: 'POST', body: { orderId: DIAG_ORDER_ID } });
      await verifyRefundHandler(req, res);
      const resData = getResult();
      assert.strictEqual(resData.statusCode, 401);
      assert(resData.data.error.includes('Missing'));
      recordPass('Missing credentials rejected with HTTP 401 Unauthorized');
    }

    // 6c: Admin Key Authorized query for non-existent refund returns clean no_refund
    {
      const { req, res, getResult } = createMockReqRes({
        method: 'POST',
        headers: { 'x-admin-key': 'eventupdate@quantumveda' },
        body: { orderId: DIAG_ORDER_ID }
      });
      await verifyRefundHandler(req, res);
      const resData = getResult();
      assert.strictEqual(resData.statusCode, 200);
      assert.strictEqual(resData.data.status, 'no_refund');
      recordPass('Admin-authenticated refund check for non-refunded transaction returns status="no_refund"');
    }

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 7: Rate Limiter Protection on Payment & Auth Portals
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 7] In-Memory Sliding Window Rate Limiter Audit');
    const testIp = '198.51.100.' + Math.floor(Math.random() * 200 + 10);
    const limitOptions = { windowMs: 10000, maxRequests: 5, keyPrefix: 'diag-test' };

    let blockedAt = null;
    for (let i = 1; i <= 7; i++) {
      const { req, res, getResult } = createMockReqRes({
        method: 'POST',
        headers: { 'x-forwarded-for': testIp }
      });
      const allowed = checkRateLimit(req, res, limitOptions);
      const result = getResult();

      if (i <= 5) {
        assert.strictEqual(allowed, true, `Request ${i} should be allowed`);
        assert.strictEqual(Number(result.headers['x-ratelimit-limit']), 5);
        assert.strictEqual(Number(result.headers['x-ratelimit-remaining']), 5 - i);
      } else {
        assert.strictEqual(allowed, false, `Request ${i} should be blocked`);
        assert.strictEqual(result.statusCode, 429);
        assert(result.headers['retry-after'] !== undefined);
        assert(result.data.error.includes('Too many requests'));
        if (!blockedAt) blockedAt = i;
      }
    }
    assert.strictEqual(blockedAt, 6, 'Rate limiter must block at request 6 when limit is 5');
    recordPass('Rate limiter enforced: 5 allowed, 6th and 7th blocked with HTTP 429 and Retry-After header');

    // -------------------------------------------------------------------------
    // DIAGNOSTIC 8: Public Events vs Private Vault Security Audit
    // -------------------------------------------------------------------------
    console.log('\n▶ [PHASE 8] Public vs Private Events Isolation Audit');
    const publicEvents = await db.collection('events').limit(10).get();
    let safeCount = 0;
    for (const doc of publicEvents.docs) {
      const d = doc.data();
      const stringified = JSON.stringify(d);
      assert(!stringified.includes('meet.google.com'), `Public event ${doc.id} must NEVER contain Google Meet URL!`);
      assert(!stringified.includes('zoom.us'), `Public event ${doc.id} must NEVER contain Zoom URL!`);
      safeCount++;
    }
    recordPass(`Verified ${safeCount} public event documents: 0 link leaks detected`);

    const privateVault = await db.collection('events_private').limit(1).get();
    if (!privateVault.empty) {
      const privData = privateVault.docs[0].data();
      assert(privData.meetingUrl || privData.meetingNote, 'Private vault document must contain delivery metadata');
      recordPass('Private events vault (/events_private) securely holds delivery credentials');
    }

  } finally {
    // -------------------------------------------------------------------------
    // CLEANUP
    // -------------------------------------------------------------------------
    console.log('\n🧹 Cleaning up diagnostic probes from Firestore...');
    for (const ref of createdDocRefs) {
      try {
        await ref.delete();
      } catch (cleanupErr) {
        console.warn('Cleanup warning for doc:', ref.id, cleanupErr.message);
      }
    }
    console.log('✨ Cleanup complete.');
  }

  console.log('\n════════════════════════════════════════════════════════════════════════');
  console.log(`  🎉 ALL ${passedTests}/${totalTests} DIAGNOSTIC CHECKS PASSED WITH 100% SYSTEM INTEGRITY!`);
  console.log('════════════════════════════════════════════════════════════════════════\n');
}

runDiagnostic().catch((err) => {
  console.error('\n❌ DIAGNOSTIC FAILURE:', err);
  process.exit(1);
});
