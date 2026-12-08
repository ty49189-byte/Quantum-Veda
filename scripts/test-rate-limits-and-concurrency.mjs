#!/usr/bin/env node

/**
 * Quantum Veda: Rate Limiting, DDoS Protection & Concurrency Test Suite
 * 
 * Verifies:
 * 1. Safe Multi-Hop IP Resolution & Header Sanitization (anti-spoofing)
 * 2. Sliding Window Rate Limiting & Standard HTTP Response Headers (429 + Retry-After)
 * 3. DDoS Memory Leak Defense & Sliding Window Garbage Collection
 * 4. In-Flight Order Concurrency Lock in create-order.js
 * 5. Concurrent Race Condition Defense in verify-payment.js (5 simultaneous requests, exactly 1 seat increment & 1 purchase)
 */

import assert from 'assert';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const require = createRequire(import.meta.url);
const {
  checkRateLimit,
  extractClientIp,
  sanitizeIp,
  cleanupStaleEntries,
  resetStore,
  _store
} = require('../backend/lib/rate-limiter.js');

const createOrderHandler = require('../backend/api/create-order.js');
const verifyPaymentHandler = require('../backend/api/verify-payment.js');
const { db } = require('../backend/lib/firebase.js');

function mockReq(options = {}) {
  return {
    method: options.method || 'POST',
    headers: {
      'content-type': 'application/json',
      ...(options.headers || {})
    },
    query: options.query || {},
    body: options.body || {},
    socket: options.socket || { remoteAddress: '127.0.0.1' },
    connection: options.connection || { remoteAddress: '127.0.0.1' }
  };
}

function mockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: null,
    setHeader(name, val) {
      headers[name.toLowerCase()] = String(val);
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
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
    end(data) {
      if (data && !this.body) {
        try {
          this.body = JSON.parse(data);
        } catch (_) {
          this.body = data;
        }
      }
      return this;
    }
  };
}

async function runTests() {
  console.log('╔══════════════════════════════════════════════════════════════════════╗');
  console.log('║   QUANTUM VEDA: RATE LIMITING, DDOS & CONCURRENCY TEST SUITE         ║');
  console.log('╚══════════════════════════════════════════════════════════════════════╝\n');

  // =========================================================================
  // SUITE 1: Multi-Hop IP Resolution & Header Sanitization
  // =========================================================================
  console.log('▶ [SUITE 1] Multi-Hop Client IP Resolution & Sanitization...');

  // 1.1 cf-connecting-ip precedence
  const reqCf = mockReq({
    headers: {
      'cf-connecting-ip': '198.51.100.42',
      'x-real-ip': '192.0.2.1',
      'x-forwarded-for': '203.0.113.10, 10.0.0.1'
    }
  });
  assert.strictEqual(extractClientIp(reqCf), '198.51.100.42', 'Should prioritize cf-connecting-ip');
  console.log('  ✔ [PASS] Correctly resolved cf-connecting-ip from Cloudflare edge');

  // 1.2 x-real-ip precedence over x-forwarded-for
  const reqRealIp = mockReq({
    headers: {
      'x-real-ip': '198.51.100.88',
      'x-forwarded-for': '203.0.113.10, 10.0.0.1'
    }
  });
  assert.strictEqual(extractClientIp(reqRealIp), '198.51.100.88', 'Should prioritize x-real-ip when cf header absent');
  console.log('  ✔ [PASS] Correctly resolved x-real-ip from reverse proxy');

  // 1.3 Multi-hop comma-separated x-forwarded-for (first valid client IP)
  const reqMultiHop = mockReq({
    headers: {
      'x-forwarded-for': '203.0.113.195, 70.41.3.18, 150.172.238.178'
    }
  });
  assert.strictEqual(extractClientIp(reqMultiHop), '203.0.113.195', 'Should extract leftmost valid client IP from proxy chain');
  console.log('  ✔ [PASS] Correctly extracted leftmost client IP from multi-hop X-Forwarded-For chain');

  // 1.4 IP Sanitization: Stripping port numbers and IPv4-mapped IPv6
  assert.strictEqual(sanitizeIp('192.168.1.1:8080'), '192.168.1.1', 'Should strip IPv4 port');
  assert.strictEqual(sanitizeIp('[2001:db8::1]:443'), '2001:db8::1', 'Should strip IPv6 port');
  assert.strictEqual(sanitizeIp('::ffff:192.0.2.5'), '192.0.2.5', 'Should normalize IPv4-mapped IPv6');
  console.log('  ✔ [PASS] IP normalization stripped port numbers & mapped prefixes cleanly');

  // 1.5 Header Spoofing & Injection Defense: Invalid strings fall back safely
  const reqSpoofed = mockReq({
    headers: {
      'cf-connecting-ip': '<script>alert("hack")</script>',
      'x-real-ip': 'not-an-ip-address',
      'x-forwarded-for': 'fake_ip_random_uuid_99827'
    },
    socket: { remoteAddress: '198.51.100.99' }
  });
  assert.strictEqual(extractClientIp(reqSpoofed), '198.51.100.99', 'Should ignore spoofed/malicious IP headers and fall back to socket IP');
  console.log('  ✔ [PASS] Rejected spoofed/malformed header injection; fell back safely to socket IP\n');

  // =========================================================================
  // SUITE 2: Sliding Window Rate Limiter & HTTP 429 Response Headers
  // =========================================================================
  console.log('▶ [SUITE 2] Sliding Window Rate Limiting & HTTP Headers...');
  resetStore();

  const testIp = '198.51.100.77';
  const limitReq = () => mockReq({
    headers: { 'x-real-ip': testIp }
  });

  // Check 1: First request within limit
  const resAllowed = mockRes();
  const allowed = checkRateLimit(limitReq(), resAllowed, { windowMs: 60000, maxRequests: 3, keyPrefix: 'test-limit' });
  assert.strictEqual(allowed, true);
  assert.strictEqual(resAllowed.getHeader('x-ratelimit-limit'), '3');
  assert.strictEqual(resAllowed.getHeader('x-ratelimit-remaining'), '2');
  assert(resAllowed.getHeader('x-ratelimit-reset'), 'Should include reset epoch timestamp');
  console.log('  ✔ [PASS] First request allowed with X-RateLimit headers (Limit: 3, Remaining: 2)');

  // Requests 2 and 3
  checkRateLimit(limitReq(), mockRes(), { windowMs: 60000, maxRequests: 3, keyPrefix: 'test-limit' });
  checkRateLimit(limitReq(), mockRes(), { windowMs: 60000, maxRequests: 3, keyPrefix: 'test-limit' });

  // Request 4: Should be throttled with HTTP 429
  const resThrottled = mockRes();
  const blocked = checkRateLimit(limitReq(), resThrottled, { windowMs: 60000, maxRequests: 3, keyPrefix: 'test-limit' });
  assert.strictEqual(blocked, false, 'Fourth request should be blocked');
  assert.strictEqual(resThrottled.statusCode, 429, 'Expected HTTP 429 status code');
  assert.strictEqual(resThrottled.getHeader('x-ratelimit-limit'), '3');
  assert.strictEqual(resThrottled.getHeader('x-ratelimit-remaining'), '0');
  assert(resThrottled.getHeader('retry-after'), 'Should include Retry-After header on 429');
  assert.strictEqual(resThrottled.body?.error, 'Too Many Requests', 'Expected error "Too Many Requests"');
  assert(typeof resThrottled.body?.retryAfter === 'number', 'Expected retryAfter in response JSON');
  console.log('  ✔ [PASS] Throttled request returned HTTP 429 with Retry-After header and { error: "Too Many Requests", retryAfter: seconds }\n');

  // =========================================================================
  // SUITE 3: DDoS Memory Leak Protection & Garbage Collection
  // =========================================================================
  console.log('▶ [SUITE 3] DDoS Protection & Memory Garbage Collection...');
  resetStore();

  const now = Date.now();
  // Simulate 200 IPs swept into store in the past (> 60s ago)
  for (let i = 0; i < 200; i++) {
    _store.set(`test:ip:10.0.${Math.floor(i / 256)}.${i % 256}`, [now - 75000]);
  }
  // And 5 active IPs
  for (let i = 0; i < 5; i++) {
    _store.set(`test:ip:172.16.0.${i}`, [now - 5000]);
  }
  assert.strictEqual(_store.size, 205, 'Store should contain 205 entries before GC');

  // Trigger cleanup
  cleanupStaleEntries(now, 60000);
  assert.strictEqual(_store.size, 5, 'Expired buckets should be garbage collected; only 5 active entries remain');
  console.log('  ✔ [PASS] Garbage collection successfully purged expired DDoS IP buckets from memory (205 -> 5 entries)\n');

  // =========================================================================
  // SUITE 4: Concurrency Defense in create-order.js
  // =========================================================================
  console.log('▶ [SUITE 4] Concurrency & In-Flight Lock in create-order.js...');
  resetStore();

  const testUserOrder = `probe_order_user_${Date.now()}`;
  const orderReq1 = mockReq({
    body: {
      planId: 'learners',
      userId: testUserOrder,
      amount: 50
    }
  });
  const orderRes1 = mockRes();
  const orderRes2 = mockRes();

  // Launch two order creation requests concurrently
  const [resA, resB] = await Promise.all([
    createOrderHandler(orderReq1, orderRes1),
    createOrderHandler(orderReq1, orderRes2)
  ]);

  // One of them must be blocked by the in-flight concurrency lock with 429
  const hasLockRejection = orderRes1.statusCode === 429 || orderRes2.statusCode === 429;
  assert.strictEqual(hasLockRejection, true, 'One of the simultaneous duplicate order requests must be rejected with 429');
  console.log('  ✔ [PASS] In-flight concurrency lock caught simultaneous duplicate order creation with HTTP 429\n');

  // =========================================================================
  // SUITE 5: Concurrent Race Condition Simulation in verify-payment.js
  // =========================================================================
  console.log('▶ [SUITE 5] Concurrent Race Condition Simulation in verify-payment.js...');
  if (!db) {
    console.warn('  ⚠ Skipping Firestore live race condition test (db not connected)');
    return;
  }

  const raceEventId = `ev-race-test-${Date.now()}`;
  const raceUserId = `cadet-race-user-${Date.now()}`;
  const eventRef = db.collection('events').doc(raceEventId);
  const userRef = db.collection('users').doc(raceUserId);
  const canonicalPurchaseDocId = `free_${raceEventId}_${raceUserId}`;
  const purchaseRef = db.collection('purchases').doc(canonicalPurchaseDocId);

  // Setup initial event in Firestore with 0 seatsSold
  await eventRef.set({
    title: 'Race Condition Test Webinar',
    publicMetadata: {
      title: 'Race Condition Test Webinar',
      cost: 0,
      isFree: true,
      seatsSold: 0,
      capacity: 100
    },
    pricing: {
      cost: 0,
      isFree: true,
      seatsSold: 0,
      capacity: 100,
      currency: 'INR'
    },
    cmsState: {
      status: 'Published'
    },
    createdAt: new Date().toISOString()
  });

  // Setup test user
  await userRef.set({
    name: 'Race Condition Tester',
    email: `${raceUserId}@quantumveda.test`,
    registeredEvents: [],
    createdAt: new Date().toISOString()
  });

  console.log(`  Initial Firestore probe: event=${raceEventId}, user=${raceUserId}`);

  // Launch 5 simultaneous registration requests for the same user and event
  const simultaneousCount = 5;
  const requests = Array.from({ length: simultaneousCount }, (_, i) => {
    const req = mockReq({
      body: {
        isFree: true,
        eventId: raceEventId,
        userId: raceUserId,
        name: 'Race Tester',
        email: `${raceUserId}@quantumveda.test`
      }
    });
    const res = mockRes();
    return verifyPaymentHandler(req, res).then(() => res);
  });

  const responses = await Promise.all(requests);

  // All 5 should receive HTTP 200 without crashes
  responses.forEach((res, idx) => {
    assert.strictEqual(res.statusCode, 200, `Request ${idx + 1} expected HTTP 200, got ${res.statusCode}`);
  });

  // Exactly 1 request should be the initial registration, and 4 should be "Already registered"
  const successCount = responses.filter(r => r.body?.message === 'Registration successful').length;
  const alreadyRegisteredCount = responses.filter(r => r.body?.message === 'Already registered').length;

  console.log(`  Responses received: ${successCount} 'Registration successful', ${alreadyRegisteredCount} 'Already registered'`);
  assert.strictEqual(successCount, 1, 'Exactly 1 request must receive "Registration successful"');
  assert.strictEqual(alreadyRegisteredCount, 4, 'Exactly 4 requests must receive "Already registered"');

  // Verify Firestore state: seatsSold must be exactly 1
  const updatedEventSnap = await eventRef.get();
  const updatedEventData = updatedEventSnap.data() || {};
  const actualSeatsSold = updatedEventData.pricing?.seatsSold ?? updatedEventData.seatsSold;
  console.log(`  Verified event seatsSold in Firestore: ${actualSeatsSold}`);
  assert.strictEqual(actualSeatsSold, 1, `seatsSold must be exactly 1, but found ${actualSeatsSold}`);

  // Verify Firestore purchases collection: exactly 1 purchase record written
  const purchaseSnap = await purchaseRef.get();
  assert.strictEqual(purchaseSnap.exists, true, 'Canonical purchase document must exist');
  assert.strictEqual(purchaseSnap.data()?.status, 'completed', 'Purchase record status must be completed');

  // Verify user registeredEvents contains eventId exactly once
  const updatedUserSnap = await userRef.get();
  const userRegs = updatedUserSnap.data()?.registeredEvents || [];
  assert.strictEqual(userRegs.filter(id => id === raceEventId).length, 1, 'User must have eventId registered exactly once');

  console.log('  ✔ [PASS] Concurrency verification complete: exactly 1 seat consumed, 1 purchase document created, and 4 duplicate requests safely resolved with "Already registered"');

  // Cleanup Firestore test probes
  console.log('  🧹 Cleaning up test probes from Firestore...');
  await purchaseRef.delete();
  await eventRef.delete();
  await userRef.delete();
  console.log('  ✨ Test probes cleaned up successfully.\n');

  console.log('══════════════════════════════════════════════════════════════════════');
  console.log('  🎉 ALL 5 TEST SUITES PASSED FLAWLESSLY!');
  console.log('══════════════════════════════════════════════════════════════════════\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Failed with Error:', err);
  process.exit(1);
});
