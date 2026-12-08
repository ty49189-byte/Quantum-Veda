import assert from 'assert';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const adminPurchases = require('../backend/api/admin-purchases');
const adminUsers = require('../backend/api/admin-users');
const adminEvents = require('../backend/api/admin-events');
const adminPlans = require('../backend/api/admin-plans');

function mockReq(options = {}) {
  return {
    method: options.method || 'GET',
    headers: {
      'x-admin-key': 'eventupdate@quantumveda',
      ...(options.headers || {}),
    },
    query: options.query || {},
    body: options.body || {},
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
    },
  };
}

async function testEndpointChunking(name, handler, key, limit = 3) {
  console.log(`\nTesting ${name} chunk pagination...`);

  // Fetch Chunk 1
  const req1 = mockReq({ query: { limit } });
  const res1 = mockRes();
  await handler(req1, res1);

  assert.strictEqual(res1.statusCode, 200);
  const chunk1 = res1.body[key] || res1.body.events || res1.body.plans || res1.body.purchases || res1.body.users;
  assert(Array.isArray(chunk1), `${name} chunk 1 must be an array`);
  assert.strictEqual(chunk1.length, limit, `${name} chunk 1 length should equal requested limit ${limit}`);
  assert.strictEqual(res1.body.hasMore, true, `${name} hasMore should be true`);
  assert(res1.body.nextCursor, `${name} nextCursor must exist`);

  const cursor1 = res1.body.nextCursor;
  console.log(`  ✔ Chunk 1 returned ${chunk1.length} items. nextCursor: ${cursor1}`);

  // Fetch Chunk 2 using startAfter
  const req2 = mockReq({ query: { limit, startAfter: cursor1 } });
  const res2 = mockRes();
  await handler(req2, res2);

  assert.strictEqual(res2.statusCode, 200);
  const chunk2 = res2.body[key] || res2.body.events || res2.body.plans || res2.body.purchases || res2.body.users;
  assert(Array.isArray(chunk2), `${name} chunk 2 must be an array`);
  assert(chunk2.length > 0, `${name} chunk 2 must return items`);

  // Verify no duplicate IDs between Chunk 1 and Chunk 2
  const ids1 = new Set(chunk1.map((item) => item.id));
  const hasOverlap = chunk2.some((item) => ids1.has(item.id));
  assert(!hasOverlap, `${name} Chunk 2 must not have overlapping document IDs with Chunk 1`);
  console.log(`  ✔ Chunk 2 returned ${chunk2.length} items without duplicate IDs.`);

  // Verify reverse-chronological ordering
  const t1 = new Date(chunk1[0].purchasedAt || chunk1[0].createdAt || chunk1[0].updatedAt || chunk1[0].date || 0).getTime();
  const t2 = new Date(chunk2[0].purchasedAt || chunk2[0].createdAt || chunk2[0].updatedAt || chunk2[0].date || 0).getTime();
  if (t1 && t2) {
    assert(t1 >= t2, `${name} Chunk 1 records must be newer or equal to Chunk 2 records`);
    console.log(`  ✔ Chronological ordering confirmed: Chunk 1 (${t1}) >= Chunk 2 (${t2})`);
  }
}

async function run() {
  console.log('====================================================');
  console.log('   FIRESTORE CHUNK FETCHING & QUOTA PROTECTION TEST  ');
  console.log('====================================================');

  await testEndpointChunking('admin-purchases', adminPurchases, 'purchases', 3);
  await testEndpointChunking('admin-users', adminUsers, 'users', 4);
  await testEndpointChunking('admin-events', adminEvents, 'events', 3);
  await testEndpointChunking('admin-plans', adminPlans, 'plans', 2);

  console.log('\n====================================================');
  console.log('   ALL CHUNK PAGINATION TESTS PASSED CLEANLY!       ');
  console.log('====================================================\n');
}

run().catch((err) => {
  console.error('Test Failed:', err);
  process.exit(1);
});
