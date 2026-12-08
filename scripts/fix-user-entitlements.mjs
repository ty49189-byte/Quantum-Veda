import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

const isDryRun = !process.argv.includes('--execute');

async function fixEntitlements() {
  console.log(`=== USER ENTITLEMENTS & SCHEMA FIX ENGINE [Mode: ${isDryRun ? 'DRY-RUN (Preview Only)' : 'LIVE EXECUTION'}] ===\n`);

  if (!db) {
    console.error('Firebase DB connection failed.');
    process.exit(1);
  }

  const usersSnap = await db.collection('users').get();
  console.log(`Found ${usersSnap.size} user documents.\n`);

  const updates = [];

  for (const doc of usersSnap.docs) {
    const data = doc.data();
    const uid = doc.id;
    let needsUpdate = false;
    const patch = {};

    // 1. Array initialization
    let plans = Array.isArray(data.purchasedPlans) ? [...data.purchasedPlans] : [];
    let events = Array.isArray(data.registeredEvents) ? [...data.registeredEvents] : [];

    if (!Array.isArray(data.purchasedPlans)) {
      patch.purchasedPlans = plans;
      needsUpdate = true;
    }
    if (!Array.isArray(data.registeredEvents)) {
      patch.registeredEvents = events;
      needsUpdate = true;
    }

    // 2. Fix legacy plan 'fellowship' -> 'builder_no_kit'
    if (plans.includes('fellowship')) {
      plans = plans.map(p => (p === 'fellowship' ? 'builder_no_kit' : p));
      // deduplicate if builder_no_kit was already there
      plans = [...new Set(plans)];
      patch.purchasedPlans = plans;
      needsUpdate = true;
    }

    // 3. Clean up non-existent test events ('ev-test-01', 'ev-test-gen')
    const originalEventsCount = events.length;
    events = events.filter(e => e !== 'ev-test-01' && e !== 'ev-test-gen');

    // 4. Grant missing paid event for Aashish Mishra (order_TluMMInanUHd6r)
    if (uid === '4RQ4XAmQolZgj63UoDnkE6fkImY2') {
      if (!events.includes('ev-gaia-revolution-webinar-2026')) {
        events.push('ev-gaia-revolution-webinar-2026');
      }
    }

    if (events.length !== originalEventsCount || (uid === '4RQ4XAmQolZgj63UoDnkE6fkImY2' && !patch.registeredEvents)) {
      patch.registeredEvents = events;
      needsUpdate = true;
    }

    // 5. Backfill missing createdAt if null
    if (!data.createdAt) {
      patch.createdAt = data.lastLoginAt || '2026-10-08T12:00:00.000Z';
      needsUpdate = true;
    }

    if (needsUpdate) {
      patch.updatedAt = new Date().toISOString();
      updates.push({ uid, email: data.email, patch });
      console.log(`[Pending Fix] User: ${data.name || uid} (${data.email})`);
      console.log('  Patch:', JSON.stringify(patch, null, 2));
    }
  }

  console.log(`\nTotal user documents requiring updates: ${updates.length}`);

  if (!isDryRun) {
    console.log('\nApplying live updates to Firestore...');
    const batch = db.batch();
    for (const u of updates) {
      batch.update(db.collection('users').doc(u.uid), u.patch);
    }
    await batch.commit();
    console.log('All updates successfully committed.');
  } else {
    console.log('\nDRY-RUN completed. No records modified. Pass --execute to apply live changes.');
  }
}

fixEntitlements().catch(err => {
  console.error('Error running fix:', err);
  process.exit(1);
});
