const assert = require('assert');
const crypto = require('crypto');
const verifyRefundHandler = require('../backend/api/verify-refund');
const razorpayWebhookHandler = require('../backend/api/webhook/razorpay');

function mockReq(options = {}) {
  return {
    method: options.method || 'POST',
    headers: {
      ...(options.headers || {})
    },
    query: options.query || {},
    body: options.body || {},
    rawBody: options.rawBody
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

async function runTests() {
  console.log('=== RUNNING REFUND & WEBHOOK TESTS ===\n');

  // Test 1: verify-refund CORS preflight
  {
    console.log('Test 1: verify-refund OPTIONS CORS preflight');
    const req = mockReq({ method: 'OPTIONS' });
    const res = mockRes();
    await verifyRefundHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.headers['access-control-allow-origin'], '*');
    assert(res.headers['access-control-allow-methods'].includes('GET'));
    assert(res.headers['access-control-allow-methods'].includes('POST'));
    console.log('  PASSED: CORS preflight OK.\n');
  }

  // Test 2: verify-refund Auth check (Unauthorized)
  {
    console.log('Test 2: verify-refund 401 when unauthorized');
    const req = mockReq({ method: 'POST', headers: {} });
    const res = mockRes();
    await verifyRefundHandler(req, res);
    assert.strictEqual(res.statusCode, 401);
    console.log('  PASSED: 401 on unauthorized.\n');
  }

  // Test 3: verify-refund Admin key auth success & missing params check
  {
    console.log('Test 3: verify-refund admin key authorized & 400 on missing params');
    const req = mockReq({
      method: 'POST',
      headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      body: {}
    });
    const res = mockRes();
    await verifyRefundHandler(req, res);
    assert.strictEqual(res.statusCode, 400);
    assert(res.body.error.includes('Missing required parameters'));
    console.log('  PASSED: Admin key accepted, 400 on empty parameters.\n');
  }

  // Test 4: verify-refund Razorpay query when no refund exists
  {
    console.log('Test 4: verify-refund returns no_refund for non-existent refundId');
    const req = mockReq({
      method: 'GET',
      headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      query: { refundId: 'rfnd_nonexistent_test_12345' }
    });
    const res = mockRes();
    await verifyRefundHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.status, 'no_refund');
    assert.strictEqual(res.body.message, 'No refund recorded for this transaction on Razorpay.');
    console.log('  PASSED: no_refund response structure verified.\n');
  }

  // Test 5: Webhook signature verification
  {
    console.log('Test 5: Webhook signature failure and validation');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'test_webhook_secret';
    process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

    // Missing signature
    const req1 = mockReq({ method: 'POST', headers: {}, body: {} });
    const res1 = mockRes();
    await razorpayWebhookHandler(req1, res1);
    assert.strictEqual(res1.statusCode, 400);

    // Invalid signature
    const req2 = mockReq({
      method: 'POST',
      headers: { 'x-razorpay-signature': 'invalid_sig' },
      body: { event: 'payment.failed' }
    });
    const res2 = mockRes();
    await razorpayWebhookHandler(req2, res2);
    assert.strictEqual(res2.statusCode, 400);
    console.log('  PASSED: Webhook rejects missing/invalid signatures.\n');
  }

  // Test 6: Webhook payment.failed handling
  {
    console.log('Test 6: Webhook payment.failed event processing');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'test_secret';
    process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

    const eventPayload = {
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_failed_999',
            order_id: 'order_test_failed_999',
            amount: 50000,
            currency: 'INR',
            error_code: 'BAD_REQUEST_ERROR',
            error_description: 'Payment was declined by bank',
            error_reason: 'payment_failed',
            error_step: 'payment_authorization',
            email: 'test@example.com',
            contact: '+919999999999',
            notes: {
              userId: 'user_test_failed_999'
            }
          }
        }
      }
    };

    const bodyStr = JSON.stringify(eventPayload);
    const signature = crypto.createHmac('sha256', webhookSecret).update(bodyStr).digest('hex');

    const req = mockReq({
      method: 'POST',
      headers: { 'x-razorpay-signature': signature },
      body: eventPayload,
      rawBody: Buffer.from(bodyStr)
    });
    const res = mockRes();
    await razorpayWebhookHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body, 'OK');
    console.log('  PASSED: Webhook payment.failed processed.\n');
  }

  // Test 7: Webhook refund.processed handling
  {
    console.log('Test 7: Webhook refund.processed event processing');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'test_secret';
    process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

    const eventPayload = {
      event: 'refund.processed',
      payload: {
        refund: {
          entity: {
            id: 'rfnd_test_processed_888',
            payment_id: 'pay_test_processed_888',
            amount: 49900,
            currency: 'INR',
            status: 'processed',
            speed_requested: 'normal',
            speed_processed: 'normal',
            acquirer_data: { arn: 'ARN123456789' },
            created_at: 1729000000,
            processed_at: 1729000100,
            notes: {
              orderId: 'order_test_processed_888'
            }
          }
        },
        payment: {
          entity: {
            id: 'pay_test_processed_888',
            order_id: 'order_test_processed_888'
          }
        }
      }
    };

    const bodyStr = JSON.stringify(eventPayload);
    const signature = crypto.createHmac('sha256', webhookSecret).update(bodyStr).digest('hex');

    const req = mockReq({
      method: 'POST',
      headers: { 'x-razorpay-signature': signature },
      body: eventPayload,
      rawBody: Buffer.from(bodyStr)
    });
    const res = mockRes();
    await razorpayWebhookHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body, 'OK');
    console.log('  PASSED: Webhook refund.processed processed.\n');
  }

  console.log('=== ALL TESTS PASSED SUCCESSFULLY ===');
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
