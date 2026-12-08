import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

async function runAudit() {
  if (!db) {
    console.error('db is null');
    process.exit(1);
  }

  // 1. Fetch plans
  const plansSnap = await db.collection('plans').get();
  const plans = [];
  plansSnap.forEach(d => {
    plans.push({ id: d.id, ...d.data() });
  });

  // 2. Fetch events
  const eventsSnap = await db.collection('events').get();
  const events = [];
  eventsSnap.forEach(d => {
    events.push({ id: d.id, ...d.data() });
  });

  // 3. Fetch purchases
  const purchasesSnap = await db.collection('purchases').get();
  const purchases = [];
  purchasesSnap.forEach(d => {
    purchases.push({ id: d.id, ...d.data() });
  });

  // 4. Fetch users
  const usersSnap = await db.collection('users').get();
  const users = [];
  usersSnap.forEach(d => {
    users.push({ id: d.id, ...d.data() });
  });

  console.log(JSON.stringify({
    summary: {
      plansCount: plans.length,
      eventsCount: events.length,
      purchasesCount: purchases.length,
      usersCount: users.length,
    },
    plans: plans.map(p => ({ id: p.id, title: p.title, name: p.name, tier: p.tier, isActive: p.isActive, status: p.status })),
    events: events.map(e => ({ id: e.id, title: e.title, status: e.cmsState?.status })),
    purchases: purchases.map(p => ({
      id: p.id,
      userId: p.userId,
      userUid: p.userUid,
      email: p.email || p.userEmail,
      itemType: p.itemType || p.type,
      itemId: p.itemId || p.planId || p.eventId,
      status: p.status,
      amount: p.amount,
      createdAt: p.createdAt,
      metadata: p.metadata
    })),
    users: users.map(u => ({
      uid: u.id,
      email: u.email || null,
      name: u.name || null,
      purchasedPlans: u.purchasedPlans || [],
      registeredEvents: u.registeredEvents || [],
      createdAt: u.createdAt || null,
      lastLoginAt: u.lastLoginAt || null,
      updatedAt: u.updatedAt || null,
      phone: u.phone || null,
      role: u.role || null,
      rawKeys: Object.keys(u)
    }))
  }, null, 2));
}

runAudit().catch(err => {
  console.error(err);
  process.exit(1);
});
