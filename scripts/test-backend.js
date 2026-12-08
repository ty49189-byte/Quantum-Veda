const assert = require('assert');
const path = require('path');
const adminEventsHandler = require('../backend/api/admin-events');
const { db } = require('../backend/lib/firebase');

function mockReq(options = {}) {
  return {
    method: options.method || 'GET',
    headers: {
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

async function runTests() {
  console.log('=== STARTING BACKEND TEST SUITE ===\n');

  // Test 1: OPTIONS CORS preflight
  {
    console.log('Test 1: OPTIONS CORS preflight');
    const req = mockReq({ method: 'OPTIONS' });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.headers['access-control-allow-origin'], '*');
    assert(res.headers['access-control-allow-methods'].includes('PUT'));
    assert(res.headers['access-control-allow-methods'].includes('DELETE'));
    console.log('  PASSED: CORS headers verified.\n');
  }

  // Test 2: 401 Unauthorized for missing / invalid key
  {
    console.log('Test 2: 401 Unauthorized for missing / invalid key');
    const req1 = mockReq({ method: 'GET', headers: {} });
    const res1 = mockRes();
    await adminEventsHandler(req1, res1);
    assert.strictEqual(res1.statusCode, 401);

    const req2 = mockReq({ method: 'GET', headers: { 'x-admin-key': 'wrong_key' } });
    const res2 = mockRes();
    await adminEventsHandler(req2, res2);
    assert.strictEqual(res2.statusCode, 401);
    console.log('  PASSED: 401 Unauthorized properly enforced.\n');
  }

  // Test 3: POST ?action=verify
  {
    console.log('Test 3: POST ?action=verify');
    const req = mockReq({
      method: 'POST',
      query: { action: 'verify' },
      headers: { 'x-admin-key': 'eventupdate@quantumveda' }
    });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.valid, true);
    console.log('  PASSED: Action verify returned valid: true.\n');
  }

  // Test 4: GET merges /events and /events_private
  {
    console.log('Test 4: GET merges /events and /events_private');
    const req = mockReq({
      method: 'GET',
      headers: { 'x-admin-key': 'eventupdate@quantumveda' }
    });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert(Array.isArray(res.body.events));
    assert(res.body.events.length > 0);
    const gaia = res.body.events.find(e => e.id === 'ev-gaia-revolution-webinar-2026');
    assert(gaia, 'ev-gaia-revolution-webinar-2026 should be present');
    assert(gaia.gatedContent, 'gatedContent should be merged');
    assert(gaia.gatedContent.meetingUrl && typeof gaia.gatedContent.meetingUrl === 'string');
    console.log(`  PASSED: GET returned ${res.body.events.length} merged events with live meeting URL: ${gaia.gatedContent.meetingUrl}\n`);
  }

  // Test 5: POST creates new event with slug evt_[title_slug]_[timestamp]
  let createdEventId = null;
  {
    console.log('Test 5: POST creates new event with slug');
    const newEventPayload = {
      title: 'Deep Space Propulsion 2027',
      publicMetadata: {
        title: 'Deep Space Propulsion 2027',
        summary: 'Future propulsion testing',
        date: '2027-05-20',
        format: 'Live webinar',
        speaker: 'Dr. Test Scientist',
        location: 'Online'
      },
      pricing: {
        currency: 'INR',
        cost: 99,
        isFree: false,
        capacity: 50
      },
      gatedContent: {
        meetingUrl: 'https://meet.google.com/test-room',
        communityUrl: 'https://discord.gg/test',
        resources: [{ title: 'Notes', url: '/notes.pdf' }]
      }
    };
    const req = mockReq({
      method: 'POST',
      headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      body: newEventPayload
    });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert([200, 201].includes(res.statusCode));
    createdEventId = res.body.id;
    assert(createdEventId, 'Created event ID must exist');
    assert(createdEventId.startsWith('evt_deep_space_propulsion_2027_'), `ID ${createdEventId} should match format`);

    // Verify separation in Firestore
    const publicDoc = await db.collection('events').doc(createdEventId).get();
    const privateDoc = await db.collection('events_private').doc(createdEventId).get();

    assert(publicDoc.exists, 'Public doc must exist in /events');
    assert(privateDoc.exists, 'Private doc must exist in /events_private');
    assert.strictEqual(publicDoc.data().gatedContent, undefined, 'Public doc must NOT contain gatedContent');
    assert.strictEqual(privateDoc.data().meetingUrl, 'https://meet.google.com/test-room');
    console.log(`  PASSED: Created ${createdEventId} with strict separation.\n`);
  }

  // Test 6: PUT updates upcoming event
  {
    console.log('Test 6: PUT updates upcoming event');
    const updatePayload = {
      id: createdEventId,
      publicMetadata: {
        title: 'Deep Space Propulsion 2027 - Updated',
        summary: 'Updated summary',
        date: '2027-06-15'
      },
      gatedContent: {
        meetingUrl: 'https://meet.google.com/updated-room'
      }
    };
    const req = mockReq({
      method: 'PUT',
      headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      body: updatePayload
    });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert.strictEqual(res.statusCode, 200);

    const updatedPublic = await db.collection('events').doc(createdEventId).get();
    const updatedPrivate = await db.collection('events_private').doc(createdEventId).get();
    assert.strictEqual(updatedPublic.data().publicMetadata.title, 'Deep Space Propulsion 2027 - Updated');
    assert.strictEqual(updatedPrivate.data().meetingUrl, 'https://meet.google.com/updated-room');
    console.log('  PASSED: Upcoming event updated successfully.\n');
  }

  // Test 7: PUT updates existing event
  {
    console.log('Test 7: PUT updates existing event with admin key');
    const updatePayload = {
      id: createdEventId,
      publicMetadata: {
        title: 'Deep Space Propulsion 2027 - Final Pass',
        summary: 'Final pass testing'
      }
    };
    const req = mockReq({
      method: 'PUT',
      headers: { 'x-admin-key': 'eventupdate@quantumveda' },
      body: updatePayload
    });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert.strictEqual(res.statusCode, 200);
    console.log('  PASSED: Event updated successfully.\n');
  }

  // Test 8: DELETE atomic batch deletes both /events and /events_private
  {
    console.log('Test 8: DELETE atomic batch deletion');
    const req = mockReq({
      method: 'DELETE',
      query: { eventId: createdEventId },
      headers: { 'x-admin-key': 'eventupdate@quantumveda' }
    });
    const res = mockRes();
    await adminEventsHandler(req, res);
    assert.strictEqual(res.statusCode, 200);

    const publicDoc = await db.collection('events').doc(createdEventId).get();
    const privateDoc = await db.collection('events_private').doc(createdEventId).get();
    assert.strictEqual(publicDoc.exists, false, 'Public doc must be deleted');
    assert.strictEqual(privateDoc.exists, false, 'Private doc must be deleted');
    console.log(`  PASSED: Atomically deleted ${createdEventId} from both collections.\n`);
  }

  console.log('=== ALL TESTS PASSED SUCCESSFULLY! ===');
}

runTests().catch(err => {
  console.error('TEST SUITE FAILED:', err);
  process.exit(1);
});
