import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'audit_dump.json'), 'utf8'));

console.log('=== PLANS ===');
data.plans.forEach(p => {
  console.log(`Plan ID: ${p._docId} | title: ${p.title} | tier: ${p.tier} | status: ${p.status}`);
});

console.log('\n=== EVENTS ===');
data.events.forEach(e => {
  console.log(`Event ID: ${e._docId} | title: ${e.title} | status: ${e.cmsState?.status}`);
});

console.log('\n=== PURCHASES ===');
data.purchases.forEach(p => {
  console.log(`Purchase ID: ${p._docId} | userId: ${p.userId} | itemType: ${p.itemType} | itemId: ${p.itemId} | status: ${p.status} | amount: ${p.amount} | notes: ${JSON.stringify(p.metadata || p.notes || {})}`);
});

console.log('\n=== USERS (Total: ' + data.users.length + ') ===');
data.users.forEach((u, i) => {
  console.log(`\n--- User ${i+1}: ${u._docId} ---`);
  console.log(`Name: ${u.name}`);
  console.log(`Email: ${u.email}`);
  console.log(`purchasedPlans:`, u.purchasedPlans);
  console.log(`registeredEvents:`, u.registeredEvents);
  console.log(`createdAt:`, u.createdAt);
  console.log(`lastLoginAt:`, u.lastLoginAt);
  console.log(`updatedAt:`, u.updatedAt);
  console.log(`role:`, u.role);
  console.log(`phone:`, u.phone);
  console.log(`isSeedAccount:`, u.isSeedAccount);
});
