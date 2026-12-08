import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'audit_dump.json'), 'utf8'));

const activePlanIds = data.plans.map(p => p._docId);
const activeEventIds = data.events.map(e => e._docId);
const userMap = new Map(data.users.map(u => [u._docId, u]));

console.log('=== COMPREHENSIVE USER ENTITLEMENTS ANALYSIS ===\n');

// 1. Group purchases by userId
const purchasesByUser = {};
data.purchases.forEach(p => {
  const uid = p.userId;
  if (!uid) return;
  if (!purchasesByUser[uid]) purchasesByUser[uid] = [];
  purchasesByUser[uid].push(p);
});

// 2. Analyze each user
const userAuditRows = [];

data.users.forEach((u, idx) => {
  const uid = u._docId;
  const userPurchases = purchasesByUser[uid] || [];
  
  const purchasedPlans = Array.isArray(u.purchasedPlans) ? u.purchasedPlans : [];
  const registeredEvents = Array.isArray(u.registeredEvents) ? u.registeredEvents : [];
  
  // Discrepancy checks:
  const invalidPlans = purchasedPlans.filter(p => !activePlanIds.includes(p));
  const invalidEvents = registeredEvents.filter(e => !activeEventIds.includes(e));
  
  // Purchases sync check:
  // Find completed plan purchases for this user
  const completedPlanPurchases = userPurchases.filter(p => p.status === 'completed' && (p.itemType === 'plan' || p.planId));
  const completedEventPurchases = userPurchases.filter(p => p.status === 'completed' && (p.itemType === 'event' || p.eventId));
  
  const missingPlansInUserDoc = [];
  completedPlanPurchases.forEach(cp => {
    const pid = cp.planId;
    if (pid && !purchasedPlans.includes(pid)) {
      missingPlansInUserDoc.push({ purchaseId: cp._docId, planId: pid, itemName: cp.itemName });
    }
  });

  const missingEventsInUserDoc = [];
  completedEventPurchases.forEach(ce => {
    const eid = ce.eventId;
    if (eid && !registeredEvents.includes(eid)) {
      missingEventsInUserDoc.push({ purchaseId: ce._docId, eventId: eid, itemName: ce.itemName });
    }
  });

  // Check if user has entitlements without any purchase record
  const orphanPlansInUserDoc = [];
  purchasedPlans.forEach(pid => {
    const hasPurchase = userPurchases.some(p => p.planId === pid);
    if (!hasPurchase) orphanPlansInUserDoc.push(pid);
  });

  const orphanEventsInUserDoc = [];
  registeredEvents.forEach(eid => {
    const hasPurchase = userPurchases.some(p => p.eventId === eid);
    if (!hasPurchase) orphanEventsInUserDoc.push(eid);
  });

  userAuditRows.push({
    index: idx + 1,
    uid,
    email: u.email || '(None)',
    name: u.name || '(None)',
    purchasedPlans,
    registeredEvents,
    createdAt: u.createdAt || null,
    lastLoginAt: u.lastLoginAt || null,
    updatedAt: u.updatedAt || null,
    isSeedAccount: !!u.isSeedAccount,
    role: u.role || 'user',
    phone: u.phone || null,
    purchasesCount: userPurchases.length,
    invalidPlans,
    invalidEvents,
    missingPlansInUserDoc,
    missingEventsInUserDoc,
    orphanPlansInUserDoc,
    orphanEventsInUserDoc,
    hasDiscrepancies: (invalidPlans.length > 0 || invalidEvents.length > 0 || missingPlansInUserDoc.length > 0 || missingEventsInUserDoc.length > 0)
  });
});

console.log(JSON.stringify(userAuditRows, null, 2));

console.log('\n=== USERS WITH DISCREPANCIES ===');
userAuditRows.filter(r => r.hasDiscrepancies).forEach(r => {
  console.log(`\nUser: ${r.name} (${r.email}) [UID: ${r.uid}]`);
  if (r.invalidPlans.length) console.log(`  Invalid Plans in array:`, r.invalidPlans);
  if (r.invalidEvents.length) console.log(`  Invalid Events in array:`, r.invalidEvents);
  if (r.missingPlansInUserDoc.length) console.log(`  Missing Plans from Purchases:`, r.missingPlansInUserDoc);
  if (r.missingEventsInUserDoc.length) console.log(`  Missing Events from Purchases:`, r.missingEventsInUserDoc);
});

console.log('\n=== ORPHAN PURCHASES (No matching user in users collection) ===');
data.purchases.forEach(p => {
  if (!p.userId || !userMap.has(p.userId)) {
    console.log(`Purchase ID: ${p._docId} | userId: ${p.userId} | status: ${p.status} | itemType: ${p.itemType} | planId: ${p.planId} | eventId: ${p.eventId}`);
  }
});
