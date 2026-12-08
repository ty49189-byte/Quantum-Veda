#!/usr/bin/env node

/**
 * Quantum Veda: End-to-End Client Service & Entitlement Flow Test Suite
 * 
 * Validates the frontend service layer:
 * 1. webapp/src/services/checkout-service.ts
 * 2. webapp/src/services/entitlements-service.ts
 * 3. webapp/src/services/events-service.ts
 * 
 * Verifies:
 * - In-flight checkout debounce locking (duplicate rapid calls with same userId and item rejected)
 * - Lock auto-expiry and clean release across all resolution paths
 * - Fast-path free registration flow logic (backend verify-payment with isFree: true)
 * - Paid checkout flow orchestration (createBackendOrder -> Razorpay options -> verifyPayment)
 * - checkHasActivePlan logic across prop, user profile, and purchases ledger
 * - Plan tier normalization and hierarchy resolution
 * - Event registration verification across profile and ledger
 * - Event filtering, sorting (upcoming ascending, past descending), and month grouping
 */

import assert from 'node:assert';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { register } from 'node:module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Register module alias loader for @/ resolution and mock firestore
register(pathToFileURL(path.resolve(__dirname, 'alias-loader.mjs')).href);

// Dynamic imports of services and mocks
const {
  executeCheckout,
  getCheckoutLockKey,
  releaseCheckoutLock,
  _inFlightCheckoutLocks,
  checkHasActivePlan,
  isPlanCheckoutItem,
  createBackendOrder,
  processFreeOrPlanRegistration,
  loadRazorpayScript,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  WHATSAPP_PHONE_NUMBER,
  WHATSAPP_BASE_URL,
} = await import('@/services/checkout-service');

const {
  normalizePlanId,
  resolveHighestPlanTier,
  isUserRegisteredForEvent,
} = await import('@/services/entitlements-service');

const {
  partitionEvents,
  filterEventsByStatus,
  groupEventsByMonth,
} = await import('@/services/events-service');

const { setMockPurchasesDocs } = await import(pathToFileURL(path.resolve(__dirname, 'mock-firestore.mjs')).href);

// Statistics
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures = [];

function pass(name, detail = '') {
  totalTests++;
  passedTests++;
  console.log(`  ✔ [PASS] ${name}${detail ? ` (${detail})` : ''}`);
}

function fail(name, error) {
  totalTests++;
  failedTests++;
  failures.push({ name, error: error.message || String(error) });
  console.error(`  ✖ [FAIL] ${name}: ${error.message || error}`);
}

// Helper to create mock user
function createMockUser({
  uid = 'cadet_user_007',
  displayName = 'Vikram Sarabhai',
  email = 'vikram@isro.gov.in',
  phoneNumber = '+919876543210',
  token = 'mock_firebase_id_token_xyz',
} = {}) {
  return {
    uid,
    displayName,
    email,
    phoneNumber,
    getIdToken: async () => token,
  };
}

// Setup browser globals for headless Node environment
let fetchInterceptor = null;
globalThis.fetch = async (url, options = {}) => {
  if (fetchInterceptor) {
    return fetchInterceptor(url, options);
  }
  return {
    ok: true,
    status: 200,
    json: async () => ({ status: 'success' }),
  };
};

// Mock Razorpay instance & constructor
let lastRazorpayInstance = null;
let lastRazorpayOptions = null;

class MockRazorpay {
  constructor(options) {
    lastRazorpayOptions = options;
    lastRazorpayInstance = this;
    this.options = options;
    this.eventListeners = {};
    this.isOpen = false;
  }

  on(event, handler) {
    this.eventListeners[event] = handler;
  }

  open() {
    this.isOpen = true;
  }

  // Test helpers to simulate user/gateway actions
  simulatePaymentSuccess(response = {}) {
    if (this.options?.handler) {
      return this.options.handler({
        razorpay_payment_id: response.razorpay_payment_id || 'pay_mock_12345',
        razorpay_order_id: response.razorpay_order_id || this.options.order_id || 'order_mock_12345',
        razorpay_signature: response.razorpay_signature || 'mock_sig_valid_123',
        ...response,
      });
    }
  }

  simulatePaymentFailure(err = {}) {
    const handler = this.eventListeners['payment.failed'];
    if (handler) {
      return handler({
        error: {
          code: err.code || 'BAD_REQUEST_ERROR',
          description: err.description || 'Payment was declined by issuing bank.',
          reason: err.reason || 'payment_failed',
          metadata: {
            payment_id: err.payment_id || 'pay_mock_fail',
            order_id: this.options.order_id,
          },
        },
      });
    }
  }

  simulateDismiss() {
    if (this.options?.modal?.ondismiss) {
      this.options.modal.ondismiss();
    }
  }
}

let lastOpenedUrl = null;
let lastOpenedTarget = null;

globalThis.window = {
  Razorpay: MockRazorpay,
  open: (url, target) => {
    lastOpenedUrl = url;
    lastOpenedTarget = target;
    return { focus: () => {} };
  },
  location: {
    href: '',
  },
};
globalThis.document = {
  createElement: (tag) => ({
    src: '',
    async: true,
    onload: null,
    onerror: null,
  }),
  body: {
    appendChild: (script) => {
      setTimeout(() => {
        if (script.onload) script.onload();
      }, 0);
    },
  },
};

async function runTestSuite() {
  console.log('╔═══════════════════════════════════════════════════════════════════════════╗');
  console.log('║   QUANTUM VEDA: CLIENT SERVICES & ENTITLEMENT E2E TEST SUITE              ║');
  console.log('╚═══════════════════════════════════════════════════════════════════════════╝\n');

  // =========================================================================
  // SUITE 1: In-Flight Checkout Debounce Locking (checkout-service.ts)
  // =========================================================================
  console.log('▶ [SUITE 1] In-Flight Checkout Debounce Locking & Concurrency Defense...');
  try {
    // Clean initial locks
    _inFlightCheckoutLocks.clear();

    const mockUser1 = createMockUser({ uid: 'user_alpha_101' });
    const mockUser2 = createMockUser({ uid: 'user_beta_202' });

    const eventItem = {
      id: 'ev-quantum-propulsion-101',
      publicMetadata: { title: 'Quantum Propulsion Workshop' },
      pricing: { isFree: true, cost: 0 },
    };

    const planItem = {
      planId: 'builder',
      title: 'Mission Vikram Builder Plan',
      cost: 499,
    };

    // Test 1.1: Lock key generation format
    const eventKey = getCheckoutLockKey(eventItem, mockUser1.uid);
    const planKey = getCheckoutLockKey(planItem, mockUser1.uid);
    assert.strictEqual(eventKey, 'user_alpha_101:event:ev-quantum-propulsion-101');
    assert.strictEqual(planKey, 'user_alpha_101:plan:builder');
    pass('Lock key generation correctly differentiates event vs plan items with userId prefix');

    // Test 1.2: Rapid duplicate checkout debounce locking
    let fetchCallCount = 0;
    let successCount = 0;
    fetchInterceptor = async (url, opts) => {
      fetchCallCount++;
      // Add slight delay to keep call in flight
      await new Promise((r) => setTimeout(r, 60));
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 'success' }),
      };
    };

    // Trigger two rapid checkouts simultaneously for same user and event
    const call1 = executeCheckout(eventItem, {
      user: mockUser1,
      onSuccess: () => successCount++,
    });

    // Check that lock is active in map
    assert.strictEqual(_inFlightCheckoutLocks.has(eventKey), true);

    const call2 = executeCheckout(eventItem, {
      user: mockUser1,
      onSuccess: () => successCount++,
    });

    await Promise.all([call1, call2]);

    assert.strictEqual(fetchCallCount, 1, 'Only exactly 1 backend call should have been made');
    assert.strictEqual(successCount, 1, 'Only 1 success callback should be triggered; duplicate debounced');
    assert.strictEqual(_inFlightCheckoutLocks.has(eventKey), false, 'Lock should be released upon completion');
    pass('Debounce locking rejected rapid duplicate concurrent checkout for same user & item');

    // Test 1.3: Concurrency isolation across different users & items
    fetchCallCount = 0;
    successCount = 0;

    const callUser1 = executeCheckout(eventItem, {
      user: mockUser1,
      onSuccess: () => successCount++,
    });
    const callUser2 = executeCheckout(eventItem, {
      user: mockUser2,
      onSuccess: () => successCount++,
    });

    // Different users have different keys
    assert.strictEqual(_inFlightCheckoutLocks.has('user_alpha_101:event:ev-quantum-propulsion-101'), true);
    assert.strictEqual(_inFlightCheckoutLocks.has('user_beta_202:event:ev-quantum-propulsion-101'), true);

    await Promise.all([callUser1, callUser2]);
    assert.strictEqual(fetchCallCount, 2, 'Distinct users must both execute without blocking each other');
    assert.strictEqual(successCount, 2);
    pass('Independent users concurrently registering for same item are correctly isolated');

    // Test 1.4: Lock release on failure
    fetchInterceptor = async () => ({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Capacity exceeded' }),
    });

    let errorCaught = null;
    await executeCheckout(eventItem, {
      user: mockUser1,
      onError: (err) => {
        errorCaught = err;
      },
    });

    assert.ok(errorCaught);
    assert.strictEqual(_inFlightCheckoutLocks.has(eventKey), false, 'Lock released even on backend error');
    pass('Debounce lock is cleanly released when checkout encounters an error');

    // Test 1.5: Lock expiration safeguard (30s)
    const staleTime = Date.now() - 35000; // 35 seconds ago
    _inFlightCheckoutLocks.set(eventKey, staleTime);

    fetchCallCount = 0;
    fetchInterceptor = async () => {
      fetchCallCount++;
      return {
        ok: true,
        status: 200,
        json: async () => ({ status: 'success' }),
      };
    };

    await executeCheckout(eventItem, {
      user: mockUser1,
    });

    assert.strictEqual(fetchCallCount, 1, 'Stale lock >30s expired and allowed new checkout execution');
    assert.strictEqual(_inFlightCheckoutLocks.has(eventKey), false);
    pass('Checkout lock older than 30s expiry automatically expires and prevents deadlock');

  } catch (err) {
    fail('SUITE 1: In-Flight Debounce Locking', err);
  }

  // =========================================================================
  // SUITE 2: Fast-Path Free & Plan-Unlocked Registration Flow
  // =========================================================================
  console.log('\n▶ [SUITE 2] Fast-Path Free & Plan-Unlocked Registration Flow...');
  try {
    const mockUser = createMockUser({
      uid: 'cadet_free_01',
      displayName: 'Aryabhata',
      email: 'aryabhata@ancient.org',
      phoneNumber: '+919999888877',
    });

    // Test 2.1: Free event registration (pricing.isFree === true)
    let capturedReq = null;
    fetchInterceptor = async (url, opts) => {
      capturedReq = { url, opts, body: JSON.parse(opts.body) };
      return {
        ok: true,
        status: 200,
        json: async () => ({ success: true, message: 'Free registration complete' }),
      };
    };

    const freeEvent = {
      id: 'ev-free-stargazing',
      publicMetadata: { title: 'Lunar Observation Night' },
      pricing: { isFree: true, cost: 0 },
    };

    let processingStates = [];
    let successFired = false;

    await executeCheckout(freeEvent, {
      user: mockUser,
      onProcessingChange: (p) => processingStates.push(p),
      onSuccess: () => {
        successFired = true;
      },
    });

    assert.strictEqual(successFired, true);
    assert.deepStrictEqual(processingStates, [true, false], 'Processing state should transition true -> false');
    assert.ok(capturedReq.url.endsWith('/api/verify-payment'), 'Calls verify-payment endpoint directly');
    assert.strictEqual(capturedReq.body.isFree, true, 'isFree payload flag must be true');
    assert.strictEqual(capturedReq.body.eventId, 'ev-free-stargazing');
    assert.strictEqual(capturedReq.body.userId, 'cadet_free_01');
    assert.strictEqual(capturedReq.body.customer.name, 'Aryabhata');
    assert.strictEqual(capturedReq.body.customer.email, 'aryabhata@ancient.org');
    assert.strictEqual(capturedReq.body.customer.contact, '+919999888877');
    assert.ok(capturedReq.opts.headers.Authorization.startsWith('Bearer mock_firebase_id_token'));
    pass('Free event invokes verify-payment with isFree: true and customer prefill without Razorpay gateway');

    // Test 2.2: Free event via cost: 0
    capturedReq = null;
    const zeroCostEvent = {
      id: 'ev-zero-cost-seminar',
      publicMetadata: { title: 'Cosmic Rays Seminar' },
      pricing: { cost: 0 },
    };
    await executeCheckout(zeroCostEvent, { user: mockUser });
    assert.strictEqual(capturedReq.body.isFree, true);
    pass('Event with cost: 0 correctly triggers fast-path free registration');

    // Test 2.3: Paid event unlocked by active membership plan entitlement
    capturedReq = null;
    const paidEvent = {
      id: 'ev-deep-space-deepdive',
      publicMetadata: { title: 'Deep Space AI Seminar' },
      pricing: { isFree: false, cost: 1500 },
    };

    // User has active membership plan in context
    await executeCheckout(paidEvent, {
      user: mockUser,
      hasActivePlan: true,
      onSuccess: () => {},
    });

    assert.ok(capturedReq.url.endsWith('/api/verify-payment'));
    assert.strictEqual(capturedReq.body.isFree, true, 'Paid event registration fast-tracked as free due to active plan entitlement');
    assert.strictEqual(capturedReq.body.eventId, 'ev-deep-space-deepdive');
    pass('Paid event ($1500) automatically bypasses payment gateway and fast-paths registration when hasActivePlan is true');

    // Test 2.4: Fast-path backend failure error handling
    fetchInterceptor = async () => ({
      ok: false,
      status: 409,
      json: async () => ({ error: 'User is already registered for this mission' }),
    });

    let receivedErr = null;
    processingStates = [];
    await executeCheckout(freeEvent, {
      user: mockUser,
      onProcessingChange: (p) => processingStates.push(p),
      onError: (err) => {
        receivedErr = err;
      },
    });

    assert.ok(receivedErr);
    assert.strictEqual(receivedErr.message, 'User is already registered for this mission');
    assert.deepStrictEqual(processingStates, [true, false]);
    pass('Fast-path registration failure properly propagates backend error message to onError handler');

  } catch (err) {
    fail('SUITE 2: Fast-Path Free Registration', err);
  }

  // =========================================================================
  // SUITE 3: Paid Checkout Direct WhatsApp Redirection Pipeline
  // =========================================================================
  console.log('\n▶ [SUITE 3] Paid Checkout Direct WhatsApp Redirection Pipeline...');
  try {
    const mockUser = createMockUser({
      uid: 'cadet_paid_009',
      displayName: 'Kalpana Chawla',
      email: 'kalpana@columbia.nasa.gov',
      phoneNumber: '+919811223344',
    });

    const paidEvent = {
      id: 'ev-orbital-mechanics-301',
      publicMetadata: { title: 'Orbital Mechanics Masterclass', date: '15 Nov 2026' },
      pricing: { isFree: false, cost: 799 },
    };

    const planItem = {
      planId: 'builder',
      title: 'Mission Vikram: Builder Program',
      cost: 999,
    };

    // Test 3.1: Pre-rendered message generator for Plans (Learners, Innovators, Builders)
    const planMessage = buildWhatsAppMessage(planItem, mockUser);
    const expectedPlanLines = [
      'Hello Quantum Veda Team! 🚀',
      'I would like to enroll in the *Mission Vikram: Builder Program* plan (₹999).',
      'Student: Kalpana Chawla (kalpana@columbia.nasa.gov)',
      'Please share the enrollment steps and onboarding access.',
    ];
    assert.strictEqual(planMessage, expectedPlanLines.join('\n'));
    pass('Pre-rendered plan message generator formats custom WhatsApp copy with authenticated student line');

    // Test 3.2: Pre-rendered message generator for Events
    const eventMessage = buildWhatsAppMessage(paidEvent, mockUser);
    const expectedEventLines = [
      'Hello Quantum Veda Team! 🛰️',
      'I would like to register for the *Orbital Mechanics Masterclass* event (Date: 15 Nov 2026, ₹799).',
      'Student: Kalpana Chawla (kalpana@columbia.nasa.gov)',
      'Please share the registration link and session details.',
    ];
    assert.strictEqual(eventMessage, expectedEventLines.join('\n'));
    pass('Pre-rendered event message generator formats custom WhatsApp copy with date, cost, and student details');

    // Test 3.3: Target WhatsApp phone number formatting & URL encoding
    const expectedPhone = '919118908095';
    assert.strictEqual(WHATSAPP_PHONE_NUMBER, expectedPhone);
    const whatsappUrl = buildWhatsAppUrl(paidEvent, mockUser);
    assert.ok(whatsappUrl.startsWith('https://wa.me/919118908095?text='));
    const urlTextParam = decodeURIComponent(whatsappUrl.split('?text=')[1]);
    assert.strictEqual(urlTextParam, eventMessage);
    pass('WhatsApp URL base and phone number 919118908095 correctly encode the pre-rendered message');

    // Test 3.4: Paid event checkout triggers window navigation, releases lock, and invokes onSuccess
    lastOpenedUrl = null;
    let checkoutSuccessPayload = null;
    let processingStates = [];

    await executeCheckout(paidEvent, {
      user: mockUser,
      hasActivePlan: false,
      onProcessingChange: (p) => processingStates.push(p),
      onSuccess: (payload) => {
        checkoutSuccessPayload = payload;
      },
    });

    assert.ok(lastOpenedUrl, 'window.open should be triggered with WhatsApp URL');
    assert.ok(lastOpenedUrl.startsWith('https://wa.me/919118908095'));
    assert.strictEqual(checkoutSuccessPayload?.isWhatsApp, true, 'onSuccess receives isWhatsApp: true');
    assert.ok(checkoutSuccessPayload?.orderId?.startsWith('wa_'), 'orderId starts with wa_ timestamp prefix');
    assert.strictEqual(_inFlightCheckoutLocks.has('cadet_paid_009:event:ev-orbital-mechanics-301'), false, 'Debounce lock cleanly released upon redirection');
    assert.deepStrictEqual(processingStates, [true, false], 'Processing state resets to false');
    pass('Paid event checkout executes direct WhatsApp redirection with onSuccess payload and cleans up lock');

    // Test 3.5: Plan checkout triggers direct WhatsApp redirection
    lastOpenedUrl = null;
    checkoutSuccessPayload = null;

    await executeCheckout(planItem, {
      user: mockUser,
      onSuccess: (payload) => {
        checkoutSuccessPayload = payload;
      },
    });

    assert.ok(lastOpenedUrl.startsWith('https://wa.me/919118908095'));
    const openedPlanMsg = decodeURIComponent(lastOpenedUrl.split('?text=')[1]);
    assert.ok(openedPlanMsg.includes('*Mission Vikram: Builder Program* plan (₹999)'));
    assert.strictEqual(checkoutSuccessPayload?.isWhatsApp, true);
    assert.strictEqual(_inFlightCheckoutLocks.has('cadet_paid_009:plan:builder'), false);
    pass('Plan checkout triggers direct WhatsApp navigation and releases lock');

    // Test 3.6: Unauthenticated visitor checkout generates clean message and redirects to WhatsApp
    lastOpenedUrl = null;
    checkoutSuccessPayload = null;

    await executeCheckout(paidEvent, {
      user: null,
      onSuccess: (payload) => {
        checkoutSuccessPayload = payload;
      },
    });

    assert.ok(lastOpenedUrl.startsWith('https://wa.me/919118908095'));
    const guestMsg = decodeURIComponent(lastOpenedUrl.split('?text=')[1]);
    assert.ok(!guestMsg.includes('Student:'), 'Unauthenticated message omits student line');
    assert.ok(guestMsg.includes('Hello Quantum Veda Team! 🛰️'));
    assert.ok(guestMsg.includes('Please share the registration link and session details.'));
    assert.strictEqual(checkoutSuccessPayload?.isWhatsApp, true);
    pass('Unauthenticated user checkout generates message without student line and redirects to WhatsApp cleanly');

  } catch (err) {
    fail('SUITE 3: Paid Checkout Direct WhatsApp Redirection Pipeline', err);
  }

  // =========================================================================
  // SUITE 4: Entitlement & Active Plan Detection Logic
  // =========================================================================
  console.log('\n▶ [SUITE 4] Plan Entitlement & Active Plan Detection Logic...');
  try {
    const testUser = createMockUser({ uid: 'user_entitlement_test' });

    // Test 4.1: Explicit prop hasActivePlan: true
    setMockPurchasesDocs([]);
    let hasPlan = await checkHasActivePlan(testUser, true, null, []);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan returns true immediately when explicit prop hasActivePlan is true');

    // Test 4.2: UserProfile purchasedPlans contains plans
    hasPlan = await checkHasActivePlan(testUser, false, { purchasedPlans: ['builder'] }, []);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan returns true when userProfile.purchasedPlans has items');

    // Test 4.3: Prop purchasedPlans contains plans
    hasPlan = await checkHasActivePlan(testUser, false, {}, ['innovators']);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan returns true when component purchasedPlans prop has items');

    // Test 4.4: Firestore purchases ledger: itemType: 'plan' and status: 'completed'
    setMockPurchasesDocs([
      { itemType: 'plan', planId: 'builder', status: 'completed' },
    ]);
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan queries purchases ledger and finds completed plan purchase');

    // Test 4.5: Firestore purchases ledger: planId exists with status: 'captured'
    setMockPurchasesDocs([
      { planId: 'fellowship', status: 'captured' },
    ]);
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan recognizes plan purchase with captured status');

    // Test 4.6: Firestore purchases ledger: legacy itemName contains 'Mission Vikram'
    setMockPurchasesDocs([
      { itemName: 'Mission Vikram Space Explorer Membership', status: 'paid' },
    ]);
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan detects legacy Mission Vikram membership purchase by title');

    // Test 4.7: Firestore purchases ledger: empty status treated as paid/successful
    setMockPurchasesDocs([
      { itemType: 'plan', status: '' },
    ]);
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, true);
    pass('checkHasActivePlan treats purchase with empty status as successfully paid');

    // Test 4.8: Firestore purchases ledger: non-paid status (refunded / failed)
    setMockPurchasesDocs([
      { itemType: 'plan', status: 'refunded' },
      { itemType: 'plan', status: 'failed' },
    ]);
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, false);
    pass('checkHasActivePlan returns false when plan purchases are refunded or failed');

    // Test 4.9: Firestore purchases ledger: only event purchases
    setMockPurchasesDocs([
      { itemType: 'event', eventId: 'ev-1', status: 'completed' },
    ]);
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, false);
    pass('checkHasActivePlan returns false when user only has event purchases (no plans)');

    // Test 4.10: Firestore purchases ledger error safety
    globalThis.__MOCK_FIRESTORE_ERROR__ = new Error('Simulated network timeout');
    hasPlan = await checkHasActivePlan(testUser, false, {}, []);
    assert.strictEqual(hasPlan, false);
    globalThis.__MOCK_FIRESTORE_ERROR__ = null;
    pass('checkHasActivePlan catches Firestore network errors safely and returns false without crash');

    // Test 4.11: normalizePlanId tests
    assert.strictEqual(normalizePlanId('fellowship'), 'builder');
    assert.strictEqual(normalizePlanId('builder'), 'builder');
    assert.strictEqual(normalizePlanId('innovators'), 'innovators');
    assert.strictEqual(normalizePlanId('innovator'), 'innovators');
    assert.strictEqual(normalizePlanId('learners'), 'learners');
    assert.strictEqual(normalizePlanId('learner'), 'learners');
    assert.strictEqual(normalizePlanId('  FELLOWSHIP TIER  '), 'builder');
    assert.strictEqual(normalizePlanId('INNOVATORS-PASS'), 'innovators');
    assert.strictEqual(normalizePlanId(''), null);
    assert.strictEqual(normalizePlanId(null), null);
    assert.strictEqual(normalizePlanId('unknown-plan-xyz'), null);
    pass('normalizePlanId canonicalizes tier IDs across variants, cases, and whitespace');

    // Test 4.12: resolveHighestPlanTier
    assert.strictEqual(resolveHighestPlanTier(['learners', 'innovators']), 'innovators');
    assert.strictEqual(resolveHighestPlanTier(['innovators', 'fellowship']), 'builder');
    assert.strictEqual(resolveHighestPlanTier(['learners']), 'learners');
    assert.strictEqual(resolveHighestPlanTier([]), null);
    assert.strictEqual(resolveHighestPlanTier(['invalid']), null);
    pass('resolveHighestPlanTier correctly prioritizes builder/fellowship > innovators > learners');

    // Test 4.13: isUserRegisteredForEvent
    // Profile registeredEvents match
    assert.strictEqual(isUserRegisteredForEvent('ev-mars-2026', ['ev-mars-2026'], []), true);
    // Purchases ledger match
    assert.strictEqual(
      isUserRegisteredForEvent('ev-mars-2026', [], [{ eventId: 'ev-mars-2026', status: 'completed' }]),
      true
    );
    assert.strictEqual(
      isUserRegisteredForEvent('ev-mars-2026', [], [{ eventId: 'ev-mars-2026', status: 'paid' }]),
      true
    );
    // Failed purchase should not register
    assert.strictEqual(
      isUserRegisteredForEvent('ev-mars-2026', [], [{ eventId: 'ev-mars-2026', status: 'failed' }]),
      false
    );
    // Unregistered event
    assert.strictEqual(isUserRegisteredForEvent('ev-unknown', ['ev-mars-2026'], []), false);
    assert.strictEqual(isUserRegisteredForEvent('', ['ev-mars-2026'], []), false);
    pass('isUserRegisteredForEvent checks both userProfile.registeredEvents and purchases ledger');

  } catch (err) {
    fail('SUITE 4: Plan Entitlement & Detection', err);
  }

  // =========================================================================
  // SUITE 5: Event Filtering, Sorting & Partitioning Engine (events-service.ts)
  // =========================================================================
  console.log('\n▶ [SUITE 5] Event Filtering, Sorting & Partitioning Engine...');
  try {
    const rawEvents = [
      {
        id: 'ev-future-near',
        publicMetadata: { title: 'Near Future Workshop', date: '2026-11-15' },
        cmsState: { status: 'Published' },
      },
      {
        id: 'ev-future-far',
        publicMetadata: { title: 'Far Future Conference', date: '2026-12-20' },
        cmsState: { status: 'Published' },
      },
      {
        id: 'ev-past-recent',
        publicMetadata: { title: 'Recent Past Symposium', date: '2026-09-10' },
        cmsState: { status: 'Published' },
      },
      {
        id: 'ev-past-old',
        publicMetadata: { title: 'Old Past Assembly', date: '2025-01-05' },
        cmsState: { status: 'Published' },
      },
      {
        id: 'ev-draft-event',
        publicMetadata: { title: 'Unpublished Draft', date: '2026-11-20' },
        cmsState: { status: 'Draft' },
      },
    ];

    // Test 5.1: partitionEvents filters drafts and partitions upcoming/past
    const { sortedUpcoming, sortedPast, allEventsPool } = partitionEvents(rawEvents);

    assert.strictEqual(
      rawEvents.some((e) => e.id === 'ev-draft-event'),
      true
    );
    assert.strictEqual(
      allEventsPool.some((e) => e.id === 'ev-draft-event'),
      false,
      'Draft events must be excluded from public pools'
    );
    pass('partitionEvents excludes non-published draft events');

    // Test 5.2: Upcoming events sorted chronologically ascending (nearest first)
    assert.strictEqual(sortedUpcoming.length, 2);
    assert.strictEqual(sortedUpcoming[0].id, 'ev-future-near');
    assert.strictEqual(sortedUpcoming[1].id, 'ev-future-far');
    pass('Upcoming events are sorted chronologically ascending (nearest event first)');

    // Test 5.3: Past events sorted chronologically descending (most recent past first)
    assert.strictEqual(sortedPast.length, 2);
    assert.strictEqual(sortedPast[0].id, 'ev-past-recent');
    assert.strictEqual(sortedPast[1].id, 'ev-past-old');
    pass('Past events are sorted chronologically descending (most recent first)');

    // Test 5.4: filterEventsByStatus
    const upcomingFiltered = filterEventsByStatus(rawEvents, 'Upcoming');
    const pastFiltered = filterEventsByStatus(rawEvents, 'Past');
    const allFiltered = filterEventsByStatus(rawEvents, 'All');

    assert.strictEqual(upcomingFiltered.length, 2);
    assert.strictEqual(pastFiltered.length, 2);
    assert.strictEqual(allFiltered.length, 4);
    pass('filterEventsByStatus returns correct subset based on active status filter');

    // Test 5.5: groupEventsByMonth
    const monthlyGroups = groupEventsByMonth(allEventsPool);
    assert.ok(monthlyGroups.length >= 3);

    const novGroup = monthlyGroups.find((g) => g.key === '2026-11');
    assert.ok(novGroup);
    assert.strictEqual(novGroup.monthName, 'November 2026');
    assert.strictEqual(novGroup.events[0].id, 'ev-future-near');

    const decGroup = monthlyGroups.find((g) => g.key === '2026-12');
    assert.ok(decGroup);
    assert.strictEqual(decGroup.monthName, 'December 2026');
    assert.strictEqual(decGroup.events[0].id, 'ev-future-far');

    // Test TBA dateless events
    const tbaEvent = {
      id: 'ev-tba',
      publicMetadata: { title: 'To Be Announced Mission' },
    };
    const tbaGroups = groupEventsByMonth([tbaEvent]);
    assert.strictEqual(tbaGroups[0].key, 'TBA');
    assert.strictEqual(tbaGroups[0].monthName, 'To Be Announced');
    pass('groupEventsByMonth organizes events into calendar month buckets and handles TBA gracefully');

  } catch (err) {
    fail('SUITE 5: Event Filtering, Sorting & Month Grouping', err);
  }

  // =========================================================================
  // SUMMARY REPORT
  // =========================================================================
  console.log('\n═══════════════════════════════════════════════════════════════════════════');
  console.log(`  E2E CLIENT SERVICE TEST RESULTS: ${passedTests}/${totalTests} PASSED`);
  if (failedTests > 0) {
    console.log(`  ⚠ FAILURES: ${failedTests}`);
    for (const f of failures) {
      console.log(`    - ${f.name}: ${f.error}`);
    }
    console.log('═══════════════════════════════════════════════════════════════════════════\n');
    process.exit(1);
  } else {
    console.log('  🎉 ALL CLIENT SERVICE & ENTITLEMENT E2E TESTS PASSED FLAWLESSLY!');
    console.log('═══════════════════════════════════════════════════════════════════════════\n');
  }
}

runTestSuite();
