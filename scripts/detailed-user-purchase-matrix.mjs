import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'audit_dump.json'), 'utf8'));

const activePlanIds = data.plans.map(p => p._docId);
const activeEventIds = data.events.map(e => e._docId);
const userMap = new Map(data.users.map(u => [u._docId, u]));

console.log('--- ACTIVE PLANS ---');
console.log(activePlanIds);

console.log('\n--- ACTIVE EVENTS ---');
console.log(activeEventIds);

console.log('\n--- PURCHASES CROSS-CHECK WITH USERS ---');
const purchasesByUser = {};

data.purchases.forEach(p => {
  const uid = p.userId;
  if (!purchasesByUser[uid]) purchasesByUser[uid] = [];
  purchasesByUser[uid].push(p);

  const userExists = uid && userMap.has(uid);
  console.log(`Purchase ID: ${p._docId}`);
  console.log(`  User ID: ${uid} (Exists in users collection? ${userExists ? 'YES' : 'NO'})`);
  console.log(`  Item Type: ${p.itemType || (p.planId ? 'plan' : p.eventId ? 'event' : 'unknown')}`);
  console.log(`  Plan ID: ${p.planId || (p.itemType === 'plan' ? p.itemId : null)}`);
  console.log(`  Event ID: ${p.eventId || (p.itemType === 'event' ? p.itemId : null)}`);
  console.log(`  Status: ${p.status}`);
  console.log(`  Purchased At: ${p.purchasedAt || p.createdAt || 'N/A'}`);
  if (userExists) {
    const u = userMap.get(uid);
    console.log(`  User Email: ${u.email}`);
    console.log(`  User purchasedPlans: ${JSON.stringify(u.purchasedPlans || [])}`);
    console.log(`  User registeredEvents: ${JSON.stringify(u.registeredEvents || [])}`);
  }
  console.log('---');
});

console.log('\n--- USERS CROSS-CHECK WITH PURCHASES ---');
data.users.forEach((u, idx) => {
  const uid = u._docId;
  const userPurchases = purchasesByUser[uid] || [];
  console.log(`User ${idx + 1}: ${uid} (${u.email || 'No email'})`);
  console.log(`  Name: ${u.name}`);
  console.log(`  purchasedPlans: ${JSON.stringify(u.purchasedPlans || [])}`);
  console.log(`  registeredEvents: ${JSON.stringify(u.registeredEvents || [])}`);
  console.log(`  Total Purchases Found in 'purchases': ${userPurchases.length}`);
  userPurchases.forEach(p => {
    console.log(`    - Purchase: ${p._docId} | status: ${p.status} | itemType: ${p.itemType} | planId: ${p.planId} | eventId: ${p.eventId}`);
  });
  
  // Check discrepancies
  const planDiscrepancies = [];
  (u.purchasedPlans || []).forEach(planId => {
    if (!activePlanIds.includes(planId)) {
      planDiscrepancies.push(`Unknown plan ID: "${planId}" (Active plans are: ${activePlanIds.join(', ')})`);
    }
  });

  const eventDiscrepancies = [];
  (u.registeredEvents || []).forEach(eventId => {
    if (!activeEventIds.includes(eventId)) {
      eventDiscrepancies.push(`Unknown event ID: "${eventId}" (Not in events collection)`);
    }
  });

  if (planDiscrepancies.length > 0) {
    console.log(`  [!] Plan Discrepancies:`, planDiscrepancies);
  }
  if (eventDiscrepancies.length > 0) {
    console.log(`  [!] Event Discrepancies:`, eventDiscrepancies);
  }
  console.log('---');
});
