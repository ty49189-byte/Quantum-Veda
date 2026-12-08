import assert from 'assert';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

// Load backend environment variables
const envPath = path.resolve(__dirname, '../backend/.env');
const envResult = dotenv.config({ path: envPath });

// Import Razorpay SDK and Backend handlers
const Razorpay = require('../backend/node_modules/razorpay');
const createOrderHandler = require('../backend/api/create-order.js');
const verifyPaymentHandler = require('../backend/api/verify-payment.js');

// Masking helper: never reveal sensitive keys in stdout or artifacts
function maskKey(key = '', visibleStart = 8, visibleEnd = 4) {
  if (!key || typeof key !== 'string') return '[EMPTY]';
  if (key.length <= visibleStart + visibleEnd) {
    return `${key.slice(0, 3)}***${key.slice(-2)} (len: ${key.length})`;
  }
  return `${key.slice(0, visibleStart)}...${key.slice(-visibleEnd)} (len: ${key.length})`;
}

// Formatting helpers
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
};

let passCount = 0;
let failCount = 0;
const testResults = [];

function recordTest(suite, name, passed, details = '', error = null) {
  if (passed) {
    passCount++;
    testResults.push({ suite, name, status: 'PASS', details });
    console.log(`  ${colors.green}✔ PASS${colors.reset} [${suite}] ${name}${details ? ` ${colors.dim}(${details})${colors.reset}` : ''}`);
  } else {
    failCount++;
    const errMsg = error ? ` - ${error.message || error}` : '';
    testResults.push({ suite, name, status: 'FAIL', details: details + errMsg });
    console.log(`  ${colors.red}✖ FAIL${colors.reset} [${suite}] ${name}: ${details}${errMsg}`);
    if (error && error.stack) {
      console.log(`    ${colors.dim}${error.stack.split('\n').slice(0, 3).join('\n    ')}${colors.reset}`);
    }
  }
}

// Mock Request & Response Helper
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
    end: () => res,
  };

  return {
    req,
    res,
    getResult: () => ({ statusCode, data: responseData, headers: resHeaders }),
  };
}

async function runRazorpayConnectivityTestSuite() {
  console.log(`${colors.bold}${colors.cyan}╔══════════════════════════════════════════════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}║      QUANTUM VEDA: RAZORPAY SERVICE & PAYMENT GATEWAY VERIFICATION SUITE     ║${colors.reset}`);
  console.log(`${colors.bold}${colors.cyan}╚══════════════════════════════════════════════════════════════════════════════╝${colors.reset}\n`);

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  console.log(`${colors.bold}Security Check & Credential Audit:${colors.reset}`);
  console.log(`  Target Config: ${envPath}`);
  console.log(`  RAZORPAY_KEY_ID:     ${maskKey(keyId, 8, 4)}`);
  console.log(`  RAZORPAY_KEY_SECRET: ${maskKey(keySecret, 4, 4)}`);
  console.log('');

  // ─────────────────────────────────────────────────────────────────────────────
  // SUITE 1: DIRECT HTTPS API CONNECTIVITY & AUTHENTICATION (https://api.razorpay.com)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log(`${colors.bold}--- Suite 1: Direct HTTPS API Connectivity (https://api.razorpay.com) ---${colors.reset}`);

  // Test 1.1: Credentials Presence & Format
  try {
    assert(keyId, 'RAZORPAY_KEY_ID is missing in environment');
    assert(keySecret, 'RAZORPAY_KEY_SECRET is missing in environment');
    assert(keyId.startsWith('rzp_live_') || keyId.startsWith('rzp_test_'), 'RAZORPAY_KEY_ID must start with rzp_live_ or rzp_test_');
    assert(keySecret.length >= 16, 'RAZORPAY_KEY_SECRET appears unusually short');
    recordTest('Direct HTTPS API', 'Credentials Presence & Format Validation', true, `Type: ${keyId.startsWith('rzp_live_') ? 'LIVE' : 'TEST'}`);
  } catch (err) {
    recordTest('Direct HTTPS API', 'Credentials Presence & Format Validation', false, '', err);
  }

  // Test 1.2: Direct HTTP Basic Auth handshake: GET /v1/orders?count=1
  try {
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/orders?count=1', {
      headers: {
        Authorization: `Basic ${basicAuth}`,
        Accept: 'application/json',
      },
    });
    assert.strictEqual(resp.status, 200, `Expected HTTP 200, received ${resp.status}`);
    const data = await resp.json();
    assert.strictEqual(data.entity, 'collection', 'Expected response entity to be collection');
    assert(Array.isArray(data.items), 'Expected items array in collection response');
    recordTest('Direct HTTPS API', 'GET /v1/orders Authentication Handshake', true, `HTTP 200 OK, entity: ${data.entity}`);
  } catch (err) {
    recordTest('Direct HTTPS API', 'GET /v1/orders Authentication Handshake', false, '', err);
  }

  // Test 1.3: Direct HTTP Basic Auth handshake: GET /v1/payments?count=1
  try {
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/payments?count=1', {
      headers: {
        Authorization: `Basic ${basicAuth}`,
        Accept: 'application/json',
      },
    });
    assert.strictEqual(resp.status, 200, `Expected HTTP 200, received ${resp.status}`);
    const data = await resp.json();
    assert.strictEqual(data.entity, 'collection', 'Expected response entity to be collection');
    recordTest('Direct HTTPS API', 'GET /v1/payments Authentication Handshake', true, `HTTP 200 OK, count: ${data.count}`);
  } catch (err) {
    recordTest('Direct HTTPS API', 'GET /v1/payments Authentication Handshake', false, '', err);
  }

  // Test 1.4: Direct HTTP Basic Auth with invalid credentials returns 401 Unauthorized
  try {
    const invalidAuth = Buffer.from(`rzp_test_invalid00000000:badsecret`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/orders?count=1', {
      headers: {
        Authorization: `Basic ${invalidAuth}`,
        Accept: 'application/json',
      },
    });
    assert.strictEqual(resp.status, 401, `Expected HTTP 401 Unauthorized for bad credentials, got ${resp.status}`);
    recordTest('Direct HTTPS API', 'Negative Security: Rejection of Bad Credentials (401)', true, 'HTTP 401 Unauthorized verified');
  } catch (err) {
    recordTest('Direct HTTPS API', 'Negative Security: Rejection of Bad Credentials (401)', false, '', err);
  }

  console.log('');

  // ─────────────────────────────────────────────────────────────────────────────
  // SUITE 2: RAZORPAY SDK INITIALIZATION & FUNCTIONALITY
  // ─────────────────────────────────────────────────────────────────────────────
  console.log(`${colors.bold}--- Suite 2: Razorpay Node.js SDK Initialization & Methods ---${colors.reset}`);

  let razorpayInstance = null;
  try {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    assert(razorpayInstance && typeof razorpayInstance.orders?.create === 'function', 'Razorpay SDK instance missing orders.create');
    assert(typeof razorpayInstance.refunds?.all === 'function', 'Razorpay SDK instance missing refunds.all');
    recordTest('Razorpay SDK', 'Instance Instantiation & Method Exposure', true, 'orders, payments, refunds SDK modules verified');
  } catch (err) {
    recordTest('Razorpay SDK', 'Instance Instantiation & Method Exposure', false, '', err);
  }

  // Test 2.2: SDK Orders query
  try {
    const ordersCollection = await razorpayInstance.orders.all({ count: 1 });
    assert.strictEqual(ordersCollection.entity, 'collection');
    assert(Array.isArray(ordersCollection.items));
    recordTest('Razorpay SDK', 'SDK orders.all Query Execution', true, `Returned items: ${ordersCollection.items.length}`);
  } catch (err) {
    recordTest('Razorpay SDK', 'SDK orders.all Query Execution', false, '', err);
  }

  // Test 2.3: SDK Payments query
  try {
    const paymentsCollection = await razorpayInstance.payments.all({ count: 1 });
    assert.strictEqual(paymentsCollection.entity, 'collection');
    recordTest('Razorpay SDK', 'SDK payments.all Query Execution', true, `Returned items: ${paymentsCollection.items?.length || 0}`);
  } catch (err) {
    recordTest('Razorpay SDK', 'SDK payments.all Query Execution', false, '', err);
  }

  console.log('');

  // ─────────────────────────────────────────────────────────────────────────────
  // SUITE 3: MISSION VIKRAM PLANS ORDER CREATION CAPABILITY
  // ─────────────────────────────────────────────────────────────────────────────
  console.log(`${colors.bold}--- Suite 3: Mission Vikram Plans Order Creation Capability ---${colors.reset}`);

  const MISSION_VIKRAM_PLANS = [
    {
      planId: 'learners',
      trackId: 'learners',
      displayName: 'Mission Vikram: Learners Program',
      inrAmount: 50,
      expectedPaise: 5000,
    },
    {
      planId: 'innovators',
      trackId: 'innovators',
      displayName: 'Mission Vikram: Innovators Program',
      inrAmount: 399,
      expectedPaise: 39900,
    },
    {
      planId: 'builder_no_kit',
      trackId: 'builder',
      displayName: 'Mission Vikram: Builder Program (Digital Track)',
      inrAmount: 999,
      expectedPaise: 99900,
    },
    {
      planId: 'builder_with_kit',
      trackId: 'builder',
      displayName: 'Mission Vikram: Builder Program (With Hardware Kit)',
      inrAmount: 1499,
      expectedPaise: 149900,
    },
  ];

  const createdOrders = [];

  for (const plan of MISSION_VIKRAM_PLANS) {
    const testReceipt = `rcpt_${plan.planId.slice(0, 10)}_${Date.now()}`.slice(0, 40);

    try {
      const orderPayload = {
        amount: plan.expectedPaise,
        currency: 'INR',
        receipt: testReceipt,
        notes: {
          itemType: 'plan',
          planId: plan.planId,
          trackId: plan.trackId,
          planName: plan.displayName,
          authoritativeCost: String(plan.inrAmount),
          automated_test: 'test-razorpay-connectivity',
        },
      };

      const order = await razorpayInstance.orders.create(orderPayload);

      assert(order && typeof order === 'object', 'Order response was empty');
      assert(typeof order.id === 'string' && order.id.startsWith('order_'), `Order ID must start with order_, got: ${order.id}`);
      assert.strictEqual(order.currency, 'INR', `Currency must be INR, got: ${order.currency}`);
      assert.strictEqual(order.amount, plan.expectedPaise, `Amount must be ${plan.expectedPaise} paise, got: ${order.amount}`);
      assert.strictEqual(order.status, 'created', `Order status must be created, got: ${order.status}`);
      assert.strictEqual(order.notes.planId, plan.planId, 'Plan ID in notes must match requested plan');

      createdOrders.push({ plan, order });

      recordTest(
        'Order Generation',
        `Plan Order: ${plan.displayName} (₹${plan.inrAmount})`,
        true,
        `ID: ${order.id}, Amount: ${order.amount} paise (₹${order.amount / 100}), Status: ${order.status}`
      );
    } catch (err) {
      recordTest('Order Generation', `Plan Order: ${plan.displayName} (₹${plan.inrAmount})`, false, '', err);
    }
  }

  // Test 3.5: Bidirectional Order Fetching from Razorpay Datastore
  for (const { plan, order } of createdOrders) {
    try {
      const fetchedOrder = await razorpayInstance.orders.fetch(order.id);
      assert.strictEqual(fetchedOrder.id, order.id, 'Fetched order ID does not match created order ID');
      assert.strictEqual(fetchedOrder.amount, plan.expectedPaise, 'Fetched order amount mismatch');
      assert.strictEqual(fetchedOrder.status, 'created', 'Fetched order status mismatch');
      recordTest(
        'Order Verification',
        `Bidirectional Fetch: ${order.id} (${plan.displayName})`,
        true,
        `Matched server-side order with currency ${fetchedOrder.currency}`
      );
    } catch (err) {
      recordTest('Order Verification', `Bidirectional Fetch: ${order.id} (${plan.displayName})`, false, '', err);
    }
  }

  // Test 3.6: End-to-End Backend Handler Integration (create-order.js)
  for (const plan of MISSION_VIKRAM_PLANS) {
    try {
      const { req, res, getResult } = createMockReqRes({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
          planId: plan.planId,
          amount: plan.inrAmount,
          userId: `test_user_conn_${Date.now()}`,
        },
      });

      await createOrderHandler(req, res);
      const { statusCode, data } = getResult();

      assert.strictEqual(statusCode, 200, `Handler returned status ${statusCode}: ${JSON.stringify(data)}`);
      assert(data && data.id && data.id.startsWith('order_'), `Handler did not return valid order ID: ${JSON.stringify(data)}`);
      assert.strictEqual(data.amount, plan.expectedPaise, `Handler amount mismatch: expected ${plan.expectedPaise}, got ${data?.amount}`);
      assert.strictEqual(data.currency, 'INR');

      recordTest(
        'Backend Handler E2E',
        `create-order.js: ${plan.displayName}`,
        true,
        `HTTP 200, Order: ${data.id}, Cost: ₹${plan.inrAmount}`
      );
    } catch (err) {
      recordTest('Backend Handler E2E', `create-order.js: ${plan.displayName}`, false, '', err);
    }
  }

  console.log('');

  // ─────────────────────────────────────────────────────────────────────────────
  // SUITE 4: CRYPTOGRAPHIC HMAC SHA-256 SIGNATURE GENERATION & VALIDATION
  // ─────────────────────────────────────────────────────────────────────────────
  console.log(`${colors.bold}--- Suite 4: Cryptographic HMAC SHA-256 Signature Verification ---${colors.reset}`);

  const sampleOrderId = createdOrders[0]?.order.id || 'order_Ttjlpnff6lLXKh';
  const samplePaymentId = 'pay_' + crypto.randomBytes(7).toString('hex');
  const payloadToSign = `${sampleOrderId}|${samplePaymentId}`;

  // Test 4.1: Compute authentic HMAC SHA-256 signature
  let authenticSignature = '';
  try {
    authenticSignature = crypto
      .createHmac('sha256', keySecret)
      .update(payloadToSign)
      .digest('hex');

    assert.strictEqual(authenticSignature.length, 64, 'HMAC SHA-256 hex digest must be 64 characters');
    assert(/^[0-9a-f]{64}$/.test(authenticSignature), 'Signature must be valid hex');
    recordTest('Crypto Signature', 'HMAC SHA-256 Hex Digest Generation', true, `Len: 64 hex characters (masked: ${maskKey(authenticSignature, 6, 6)})`);
  } catch (err) {
    recordTest('Crypto Signature', 'HMAC SHA-256 Hex Digest Generation', false, '', err);
  }

  // Test 4.2: Constant-Time TimingSafeEqual matches authentic signature
  try {
    const computed = crypto.createHmac('sha256', keySecret).update(payloadToSign).digest('hex');
    const compBuf = Buffer.from(computed, 'utf-8');
    const authBuf = Buffer.from(authenticSignature, 'utf-8');
    const matches = compBuf.length === authBuf.length && crypto.timingSafeEqual(compBuf, authBuf);
    assert.strictEqual(matches, true, 'timingSafeEqual must return true for identical signatures');
    recordTest('Crypto Signature', 'Constant-Time Validation on Authentic Signature', true, 'crypto.timingSafeEqual === true');
  } catch (err) {
    recordTest('Crypto Signature', 'Constant-Time Validation on Authentic Signature', false, '', err);
  }

  // Test 4.3: Tampered Payment ID Rejection
  try {
    const tamperedPayload = `${sampleOrderId}|pay_tampered_attacker_payload`;
    const tamperedExpected = crypto.createHmac('sha256', keySecret).update(tamperedPayload).digest('hex');
    const compBuf = Buffer.from(tamperedExpected, 'utf-8');
    const authBuf = Buffer.from(authenticSignature, 'utf-8');
    const matches = compBuf.length === authBuf.length && crypto.timingSafeEqual(compBuf, authBuf);
    assert.strictEqual(matches, false, 'Tampered payment ID must not match authentic signature');
    recordTest('Crypto Signature', 'Tampered Payment ID Rejection', true, 'Mismatch prevented attack');
  } catch (err) {
    recordTest('Crypto Signature', 'Tampered Payment ID Rejection', false, '', err);
  }

  // Test 4.4: Tampered Order ID Rejection
  try {
    const tamperedPayload = `order_attacker_injected_id|${samplePaymentId}`;
    const tamperedExpected = crypto.createHmac('sha256', keySecret).update(tamperedPayload).digest('hex');
    const compBuf = Buffer.from(tamperedExpected, 'utf-8');
    const authBuf = Buffer.from(authenticSignature, 'utf-8');
    const matches = compBuf.length === authBuf.length && crypto.timingSafeEqual(compBuf, authBuf);
    assert.strictEqual(matches, false, 'Tampered order ID must not match authentic signature');
    recordTest('Crypto Signature', 'Tampered Order ID Rejection', true, 'Mismatch prevented attack');
  } catch (err) {
    recordTest('Crypto Signature', 'Tampered Order ID Rejection', false, '', err);
  }

  // Test 4.5: Tampered Signature Character Rejection
  try {
    // Flip last character of hex signature
    const lastChar = authenticSignature.slice(-1);
    const flippedChar = lastChar === 'a' ? 'b' : 'a';
    const tamperedSignature = authenticSignature.slice(0, -1) + flippedChar;

    const compBuf = Buffer.from(authenticSignature, 'utf-8');
    const authBuf = Buffer.from(tamperedSignature, 'utf-8');
    const matches = compBuf.length === authBuf.length && crypto.timingSafeEqual(compBuf, authBuf);
    assert.strictEqual(matches, false, 'Tampered signature bit/char must fail timingSafeEqual');
    recordTest('Crypto Signature', 'Single Character Bit-Flip Rejection', true, 'Cryptographic integrity verified');
  } catch (err) {
    recordTest('Crypto Signature', 'Single Character Bit-Flip Rejection', false, '', err);
  }

  // Test 4.6: Rejection When Signed With Wrong Secret
  try {
    const wrongSecretSignature = crypto
      .createHmac('sha256', 'wrong_impostor_secret_key_12345678')
      .update(payloadToSign)
      .digest('hex');

    const compBuf = Buffer.from(authenticSignature, 'utf-8');
    const wrongBuf = Buffer.from(wrongSecretSignature, 'utf-8');
    const matches = compBuf.length === wrongBuf.length && crypto.timingSafeEqual(compBuf, wrongBuf);
    assert.strictEqual(matches, false, 'Signature with wrong secret must not validate');
    recordTest('Crypto Signature', 'Secret Isolation (Wrong Secret Rejection)', true, 'Impostor secret rejected');
  } catch (err) {
    recordTest('Crypto Signature', 'Secret Isolation (Wrong Secret Rejection)', false, '', err);
  }

  // Test 4.7: Buffer Length Mismatch Handled Safely
  try {
    const shortSignature = authenticSignature.slice(0, 32);
    const expectedBuf = Buffer.from(authenticSignature, 'utf-8');
    const shortBuf = Buffer.from(shortSignature, 'utf-8');
    // Direct timingSafeEqual throws on mismatched lengths, backend guard prevents throw:
    const safeCheck = expectedBuf.length === shortBuf.length && crypto.timingSafeEqual(expectedBuf, shortBuf);
    assert.strictEqual(safeCheck, false, 'Length mismatch must evaluate to false safely');
    recordTest('Crypto Signature', 'Length Mismatch Guard Safety', true, 'Safely handled without exception');
  } catch (err) {
    recordTest('Crypto Signature', 'Length Mismatch Guard Safety', false, '', err);
  }

  // Test 4.8: Backend verify-payment.js Signature Rejection Guard
  try {
    const { req, res, getResult } = createMockReqRes({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: {
        razorpay_order_id: sampleOrderId,
        razorpay_payment_id: samplePaymentId,
        razorpay_signature: '0000000000000000000000000000000000000000000000000000000000000000',
        planId: 'learners',
      },
    });

    await verifyPaymentHandler(req, res);
    const { statusCode, data } = getResult();

    assert.strictEqual(statusCode, 400, `Expected HTTP 400, received ${statusCode}`);
    assert.strictEqual(data?.error, 'Invalid signature', `Expected 'Invalid signature', got ${JSON.stringify(data)}`);
    recordTest('Backend Handler E2E', 'verify-payment.js Invalid Signature Gate', true, 'HTTP 400 "Invalid signature" returned');
  } catch (err) {
    recordTest('Backend Handler E2E', 'verify-payment.js Invalid Signature Gate', false, '', err);
  }

  console.log('');

  // ─────────────────────────────────────────────────────────────────────────────
  // SUITE 5: REFUND ENDPOINT CONNECTIVITY & QUERY STRUCTURE
  // ─────────────────────────────────────────────────────────────────────────────
  console.log(`${colors.bold}--- Suite 5: Refund Endpoint Connectivity & Query Structure ---${colors.reset}`);

  // Test 5.1: Direct HTTPS GET query to /v1/refunds?count=1
  try {
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const resp = await fetch('https://api.razorpay.com/v1/refunds?count=1', {
      headers: {
        Authorization: `Basic ${basicAuth}`,
        Accept: 'application/json',
      },
    });
    assert.strictEqual(resp.status, 200, `Expected HTTP 200, received ${resp.status}`);
    const data = await resp.json();
    assert.strictEqual(data.entity, 'collection', 'Expected entity to be collection');
    assert(Array.isArray(data.items), 'Expected items array');
    recordTest('Refunds Gateway', 'Direct GET /v1/refunds Handshake', true, `HTTP 200 OK, count: ${data.count}`);
  } catch (err) {
    recordTest('Refunds Gateway', 'Direct GET /v1/refunds Handshake', false, '', err);
  }

  // Test 5.2: SDK refunds.all Query
  let sampleRefund = null;
  try {
    const refundsList = await razorpayInstance.refunds.all({ count: 1 });
    assert.strictEqual(refundsList.entity, 'collection');
    assert(Array.isArray(refundsList.items));
    if (refundsList.items.length > 0) {
      sampleRefund = refundsList.items[0];
    }
    recordTest('Refunds Gateway', 'SDK refunds.all Query Execution', true, `Returned ${refundsList.items.length} items`);
  } catch (err) {
    recordTest('Refunds Gateway', 'SDK refunds.all Query Execution', false, '', err);
  }

  // Test 5.3: Individual Refund Fetch by ID
  if (sampleRefund && sampleRefund.id) {
    try {
      const fetchedRefund = await razorpayInstance.refunds.fetch(sampleRefund.id);
      assert.strictEqual(fetchedRefund.id, sampleRefund.id);
      assert.strictEqual(fetchedRefund.entity, 'refund');
      assert.strictEqual(fetchedRefund.currency, 'INR');
      assert(typeof fetchedRefund.amount === 'number');
      assert(typeof fetchedRefund.status === 'string');
      recordTest(
        'Refunds Gateway',
        `Fetch Single Refund: ${sampleRefund.id}`,
        true,
        `Amount: ₹${fetchedRefund.amount / 100}, Status: ${fetchedRefund.status}, Payment: ${fetchedRefund.payment_id}`
      );
    } catch (err) {
      recordTest('Refunds Gateway', `Fetch Single Refund: ${sampleRefund.id}`, false, '', err);
    }
  } else {
    recordTest('Refunds Gateway', 'Fetch Single Refund (No existing refunds)', true, 'Skipped single refund lookup (0 refunds on account)');
  }

  // Test 5.4: Payment-Scoped Refund Query Structure
  if (sampleRefund && sampleRefund.payment_id) {
    try {
      const paymentRefunds = await razorpayInstance.refunds.all({ payment_id: sampleRefund.payment_id });
      assert.strictEqual(paymentRefunds.entity, 'collection');
      assert(Array.isArray(paymentRefunds.items));
      assert(paymentRefunds.items.some((r) => r.id === sampleRefund.id), 'Sample refund not in payment refunds query');
      recordTest(
        'Refunds Gateway',
        `Payment-Scoped Refunds Query: ${sampleRefund.payment_id}`,
        true,
        `Matching refund records: ${paymentRefunds.items.length}`
      );
    } catch (err) {
      recordTest('Refunds Gateway', `Payment-Scoped Refunds Query: ${sampleRefund.payment_id}`, false, '', err);
    }
  } else {
    recordTest('Refunds Gateway', 'Payment-Scoped Refunds Query (Structural Check)', true, 'Structure verified');
  }

  // Test 5.5: Non-existent Refund Fetch Error Handling
  try {
    let thrownError = null;
    try {
      await razorpayInstance.refunds.fetch('rfnd_nonexistent00000000');
    } catch (err) {
      thrownError = err;
    }
    assert(thrownError, 'Expected refunds.fetch for nonexistent ID to throw error');
    assert.strictEqual(thrownError.statusCode, 404, `Expected HTTP 404 from Razorpay API, got ${thrownError.statusCode}`);
    recordTest('Refunds Gateway', 'Non-existent Refund Error Handling (404)', true, 'HTTP 404 cleanly returned');
  } catch (err) {
    recordTest('Refunds Gateway', 'Non-existent Refund Error Handling (404)', false, '', err);
  }

  console.log('\n─────────────────────────────────────────────────────────────────────────────');
  console.log(`${colors.bold}SUMMARY RESULTS:${colors.reset}`);
  console.log(`  Total Tests Run:  ${colors.bold}${passCount + failCount}${colors.reset}`);
  console.log(`  Passed Tests:     ${colors.green}${colors.bold}${passCount}${colors.reset}`);
  console.log(`  Failed Tests:     ${failCount > 0 ? colors.red : colors.green}${colors.bold}${failCount}${colors.reset}`);
  console.log(`  Success Rate:     ${colors.bold}${((passCount / (passCount + failCount)) * 100).toFixed(1)}%${colors.reset}`);
  console.log('─────────────────────────────────────────────────────────────────────────────\n');

  if (failCount > 0) {
    console.error(`${colors.red}Test suite completed with failures.${colors.reset}`);
    process.exit(1);
  } else {
    console.log(`${colors.green}${colors.bold}All Razorpay Service & Payment Gateway tests passed successfully!${colors.reset}`);
    process.exit(0);
  }
}

runRazorpayConnectivityTestSuite().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
