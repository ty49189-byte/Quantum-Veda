const assert = require('assert');
const path = require('path');

const adminEvents = require('../backend/api/admin-events');
const adminPlans = require('../backend/api/admin-plans');
const adminPurchases = require('../backend/api/admin-purchases');
const adminUsers = require('../backend/api/admin-users');
const adminMetrics = require('../backend/api/admin-metrics');

function mockReq(options = {}) {
  return {
    method: options.method || 'GET',
    headers: {
      'x-admin-key': 'eventupdate@quantumveda',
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

async function runVerification() {
  console.log('====================================================');
  console.log('   BACKEND API NORMALIZER: COMPREHENSIVE TEST SUITE  ');
  console.log('====================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  function recordPass(testName) {
    totalTests++;
    passedTests++;
    console.log(`[PASS] ${testName}`);
  }

  // --- SUITE 1: admin-events ---
  console.log('\n--- SUITE 1: admin-events.js ---');
  {
    const req = mockReq({ method: 'GET' });
    const res = mockRes();
    await adminEvents(req, res);

    assert.strictEqual(res.statusCode, 200, 'GET admin-events should return 200');
    assert(Array.isArray(res.body.events), 'Events should be an array');
    assert(res.body.events.length > 0, 'Should return events');
    recordPass('admin-events: Returns 200 with events list');

    // Check coalescence of required fields on every event
    const requiredFields = ['title', 'summary', 'date', 'format', 'speaker', 'capacity', 'cost', 'seatsSold'];
    for (const event of res.body.events) {
      for (const field of requiredFields) {
        assert(
          event[field] !== undefined,
          `Event ${event.id} top-level field '${field}' must not be undefined`
        );
        assert(
          event.publicMetadata && event.publicMetadata[field] !== undefined,
          `Event ${event.id} publicMetadata.${field} must not be undefined`
        );
      }
    }
    recordPass(`admin-events: All ${res.body.events.length} events have top-level and publicMetadata fields coalesced (NEVER undefined)`);

    // Check dynamic seatsSold calculation for events with purchases
    const evTest01 = res.body.events.find(e => e.id === 'ev-test-01');
    assert(evTest01, 'ev-test-01 should exist in events');
    assert(evTest01.seatsSold > 0, `ev-test-01 should have dynamic seatsSold computed from purchases (got ${evTest01.seatsSold})`);
    assert.strictEqual(evTest01.seatsSold, evTest01.pricing.seatsSold, 'Top-level and pricing seatsSold must match');
    recordPass(`admin-events: Dynamic seatsSold computed from purchases for ev-test-01 (seatsSold: ${evTest01.seatsSold})`);

    // Check unauthorized request
    const unauthReq = mockReq({ method: 'GET', headers: { 'x-admin-key': 'bad-key' } });
    const unauthRes = mockRes();
    await adminEvents(unauthReq, unauthRes);
    assert.strictEqual(unauthRes.statusCode, 401, 'Unauthorized request must return 401');
    recordPass('admin-events: Rejects unauthorized requests with 401');
  }

  // --- SUITE 2: admin-plans ---
  console.log('\n--- SUITE 2: admin-plans.js ---');
  {
    const req = mockReq({ method: 'GET' });
    const res = mockRes();
    await adminPlans(req, res);

    assert.strictEqual(res.statusCode, 200, 'GET admin-plans should return 200');
    assert(Array.isArray(res.body.plans), 'Plans should be an array');
    assert(res.body.plans.length > 0, 'Should return plans');
    recordPass('admin-plans: Returns 200 with plans list');

    // Check dynamic metrics on plans
    for (const plan of res.body.plans) {
      assert(typeof plan.verifiedPurchases === 'number', `Plan ${plan.id} must have verifiedPurchases`);
      assert(typeof plan.enrolledStudents === 'number', `Plan ${plan.id} must have enrolledStudents`);
      assert(typeof plan.revenue === 'number', `Plan ${plan.id} must have revenue`);
      assert(typeof plan.availableSeats === 'number', `Plan ${plan.id} must have availableSeats`);
      assert(typeof plan.totalCapacity === 'number', `Plan ${plan.id} must have totalCapacity`);
      assert(plan.availableSeats >= 0, `Plan ${plan.id} availableSeats must be non-negative`);
      assert.strictEqual(plan.pricing.membersEnrolled, plan.enrolledStudents, 'Pricing membersEnrolled must match enrolledStudents');
    }
    recordPass(`admin-plans: All ${res.body.plans.length} plans contain verifiedPurchases, enrolledStudents, revenue, and availableSeats`);

    // Verify fellowship aliasing to builder_no_kit
    const builderNoKit = res.body.plans.find(p => p.id === 'builder_no_kit');
    assert(builderNoKit, 'builder_no_kit plan must exist');
    assert(builderNoKit.verifiedPurchases >= 2, `builder_no_kit must count fellowship purchases (found ${builderNoKit.verifiedPurchases})`);
    assert(builderNoKit.enrolledStudents >= 2, `builder_no_kit must count fellowship users (found ${builderNoKit.enrolledStudents})`);
    assert(builderNoKit.revenue >= 2, `builder_no_kit revenue must include fellowship amounts (found ${builderNoKit.revenue})`);
    assert(builderNoKit.aliases && builderNoKit.aliases.includes('fellowship'), 'builder_no_kit must list fellowship as alias');
    recordPass(`admin-plans: fellowship purchases and enrollments correctly attributed to builder_no_kit`);

    // Verify query aliasing for fellowship
    const reqFellowship = mockReq({ method: 'GET', query: { planId: 'fellowship' } });
    const resFellowship = mockRes();
    await adminPlans(reqFellowship, resFellowship);
    assert.strictEqual(resFellowship.statusCode, 200);
    assert.strictEqual(resFellowship.body.plans[0].id, 'builder_no_kit', 'Querying ?planId=fellowship must resolve to builder_no_kit');
    recordPass('admin-plans: Query parameter ?planId=fellowship seamlessly returns builder_no_kit');
  }

  // --- SUITE 3: admin-purchases ---
  console.log('\n--- SUITE 3: admin-purchases.js ---');
  {
    const req = mockReq({ method: 'GET' });
    const res = mockRes();
    await adminPurchases(req, res);

    assert.strictEqual(res.statusCode, 200, 'GET admin-purchases should return 200');
    assert(Array.isArray(res.body.purchases), 'Purchases should be an array');
    assert(res.body.purchases.length > 0, 'Should return purchases');
    recordPass(`admin-purchases: Returns 200 with ${res.body.purchases.length} normalized purchase records`);

    // Validate normalized fields on all purchases
    for (const purchase of res.body.purchases) {
      assert(purchase.id, 'Purchase must have id');
      assert(purchase.orderId, 'Purchase must have orderId');
      assert(purchase.status, 'Purchase must have status');
      assert(purchase.financials && typeof purchase.financials.amountPaid === 'number', 'Purchase must have financials.amountPaid');
      assert(purchase.financials.currency, 'Purchase must have financials.currency');
      assert(purchase.purchasedAt, 'Purchase must have purchasedAt');
      assert(typeof purchase.planId === 'string', 'Purchase must have planId string');
      assert(typeof purchase.eventId === 'string', 'Purchase must have eventId string');
      assert(typeof purchase.userName === 'string', 'Purchase must have userName string');
      assert(typeof purchase.userEmail === 'string', 'Purchase must have userEmail string');
    }
    recordPass('admin-purchases: All purchase records contain planId, eventId, userName, userEmail, financials, status, purchasedAt');

    // Check userName / userEmail hydration from users collection
    const paidPurchase = res.body.purchases.find(p => p.id === 'order_TmD9lmQBwmPczw');
    assert(paidPurchase, 'order_TmD9lmQBwmPczw should exist');
    assert(paidPurchase.userName === 'Aashish Mishra', `userName should be populated from users (got ${paidPurchase.userName})`);
    assert(paidPurchase.userEmail === 'aashishmishra9265@gmail.com', `userEmail should be populated from users (got ${paidPurchase.userEmail})`);
    recordPass(`admin-purchases: Cross-referenced users collection to populate userName ("${paidPurchase.userName}") and userEmail ("${paidPurchase.userEmail}")`);

    // Check search filter
    const searchReq = mockReq({ method: 'GET', query: { search: 'Aashish' } });
    const searchRes = mockRes();
    await adminPurchases(searchReq, searchRes);
    assert.strictEqual(searchRes.statusCode, 200);
    assert(searchRes.body.purchases.length > 0, 'Search by user name should return results');
    assert(searchRes.body.purchases.every(p => p.userName.toLowerCase().includes('aashish') || p.userEmail.toLowerCase().includes('aashish')), 'All results should match search query');
    recordPass(`admin-purchases: Search filter works accurately (${searchRes.body.purchases.length} records matching "Aashish")`);
  }

  // --- SUITE 4: admin-users ---
  console.log('\n--- SUITE 4: admin-users.js ---');
  {
    const req = mockReq({ method: 'GET' });
    const res = mockRes();
    await adminUsers(req, res);

    assert.strictEqual(res.statusCode, 200, 'GET admin-users should return 200');
    assert(Array.isArray(res.body.users), 'Users should be an array');
    assert(res.body.users.length > 0, 'Should return users');
    recordPass(`admin-users: Returns 200 with ${res.body.users.length} normalized user records`);

    // Validate normalized fields on all users
    for (const user of res.body.users) {
      assert(user.id, 'User must have id');
      assert(user.uid, 'User must have uid');
      assert(typeof user.isActive === 'boolean', 'User must have boolean isActive');
      assert(typeof user.isCurrent === 'boolean', 'User must have boolean isCurrent');
      assert(typeof user.hasPaidPlan === 'boolean', 'User must have boolean hasPaidPlan');
      assert(Array.isArray(user.purchasedPlans), 'User must have purchasedPlans array');
      assert(Array.isArray(user.registeredEvents), 'User must have registeredEvents array');
      // No 'fellowship' in purchasedPlans (should be normalized to builder_no_kit)
      assert(!user.purchasedPlans.includes('fellowship'), `User ${user.id} purchasedPlans must not contain un-aliased 'fellowship'`);
    }
    recordPass('admin-users: All user objects contain normalized hasPaidPlan, purchasedPlans, registeredEvents, isActive, isCurrent');

    // Check user with fellowship normalized
    const aashish = res.body.users.find(u => u.name === 'Aashish Mishra' && u.hasPaidPlan);
    assert(aashish, 'Aashish Mishra with paid plan must exist');
    assert(aashish.purchasedPlans.includes('builder_no_kit'), 'fellowship was normalized to builder_no_kit');
    assert(aashish.registeredEvents.length > 0, 'registeredEvents correctly aggregated from purchases and user doc');
    recordPass(`admin-users: User fellowship aliased to builder_no_kit (plans: [${aashish.purchasedPlans.join(', ')}], events: [${aashish.registeredEvents.join(', ')}])`);

    // Check filter by paid
    const paidReq = mockReq({ method: 'GET', query: { filter: 'paid' } });
    const paidRes = mockRes();
    await adminUsers(paidReq, paidRes);
    assert.strictEqual(paidRes.statusCode, 200);
    assert(paidRes.body.users.every(u => u.hasPaidPlan), 'All users in paid filter must have hasPaidPlan === true');
    recordPass(`admin-users: Paid filter returns only users with paid plans (${paidRes.body.users.length} users)`);
  }

  // --- SUITE 5: admin-metrics ---
  console.log('\n--- SUITE 5: admin-metrics.js ---');
  {
    const req = mockReq({ method: 'GET' });
    const res = mockRes();
    await adminMetrics(req, res);

    assert.strictEqual(res.statusCode, 200, 'GET admin-metrics should return 200');
    const m = res.body;

    assert(typeof m.totalUsers === 'number' && m.totalUsers > 0, 'totalUsers must be a positive number');
    assert(typeof m.activeUsers === 'number', 'activeUsers must be a number');
    assert(typeof m.currentUsers === 'number', 'currentUsers must be a number');
    assert(typeof m.paidPlanUsers === 'number', 'paidPlanUsers must be a number');
    assert(typeof m.totalPurchases === 'number' && m.totalPurchases > 0, 'totalPurchases must be a positive number');
    assert(typeof m.totalRevenue === 'number' && m.totalRevenue > 0, 'totalRevenue must be a positive number');
    assert(typeof m.totalPlans === 'number' && m.totalPlans > 0, 'totalPlans must be a positive number');
    assert(typeof m.totalEvents === 'number' && m.totalEvents > 0, 'totalEvents must be a positive number');
    recordPass(`admin-metrics: Total users (${m.totalUsers}), Active (${m.activeUsers}), Current (${m.currentUsers}), Paid (${m.paidPlanUsers}), Revenue (INR ${m.totalRevenue})`);

    // Check plan breakdown
    assert(m.planBreakdown && typeof m.planBreakdown === 'object', 'planBreakdown must be an object');
    assert(m.planBreakdown['builder_no_kit'] !== undefined, 'planBreakdown must include builder_no_kit');
    assert.strictEqual(m.planBreakdown['builder_no_kit'], 2, 'builder_no_kit should have 2 enrolled (fellowship alias)');
    recordPass(`admin-metrics: planBreakdown accurately calculated (builder_no_kit: ${m.planBreakdown['builder_no_kit']}, learners: ${m.planBreakdown['learners']}, innovators: ${m.planBreakdown['innovators']})`);

    // Check capacity metrics
    assert(m.capacityMetrics && typeof m.capacityMetrics === 'object', 'capacityMetrics must exist');
    assert(m.capacityMetrics.plans && typeof m.capacityMetrics.plans.totalCapacity === 'number', 'capacityMetrics.plans must have totalCapacity');
    assert(m.capacityMetrics.plans.enrolled > 0, 'capacityMetrics.plans must have enrolled');
    assert(m.capacityMetrics.events && typeof m.capacityMetrics.events.totalCapacity === 'number', 'capacityMetrics.events must have totalCapacity');
    assert(m.capacityMetrics.events.seatsSold > 0, 'capacityMetrics.events must have seatsSold');
    assert(m.capacityMetrics.totalCapacity === m.capacityMetrics.plans.totalCapacity + m.capacityMetrics.events.totalCapacity, 'totalCapacity must equal plans + events capacity');
    recordPass(`admin-metrics: capacityMetrics dynamically calculated (Plans: ${m.capacityMetrics.plans.enrolled}/${m.capacityMetrics.plans.totalCapacity}, Events: ${m.capacityMetrics.events.seatsSold}/${m.capacityMetrics.events.totalCapacity})`);

    // Check recent purchases
    assert(Array.isArray(m.recentPurchases), 'recentPurchases must be an array');
    assert(m.recentPurchases.length > 0, 'recentPurchases must contain items');
    assert(m.recentPurchases[0].userName, 'recentPurchases items must have userName');
    recordPass(`admin-metrics: recentPurchases contains ${m.recentPurchases.length} normalized items`);
  }

  console.log('\n====================================================');
  console.log(`   ALL TESTS PASSED: ${passedTests}/${totalTests} CHECKS SUCCESSFUL!`);
  console.log('====================================================\n');
}

runVerification().then(() => {
  process.exit(0);
}).catch((err) => {
  console.error('\n[TEST FAILURE]:', err);
  process.exit(1);
});
