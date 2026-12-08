import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

async function fixTestPurchasesAndUser() {
  if (!db) {
    console.error('db is null');
    process.exit(1);
  }

  // 1. Ensure user_test_failed_999 exists in users collection
  const userRef = db.collection('users').doc('user_test_failed_999');
  await userRef.set({
    name: 'Test User',
    email: 'test@example.com',
    phone: '+919999999999',
    role: 'tester',
    isSeedAccount: true,
    isSyntheticFixture: true,
    createdAt: '2026-10-29T12:25:49.104Z',
    purchasedPlans: [],
    registeredEvents: [],
    updatedAt: new Date().toISOString()
  }, { merge: true });
  console.log('✔ users/user_test_failed_999 created / synced.');

  // 2. Standardize order_test_failed_999
  const failedRef = db.collection('purchases').doc('order_test_failed_999');
  await failedRef.set({
    itemType: 'plan',
    planId: 'innovators',
    trackId: 'innovators',
    itemName: 'Mission Vikram: Innovators Program (Failed Attempt)',
    purchasedAt: '2026-10-29T12:25:49.104Z',
    eventId: null,
  }, { merge: true });
  console.log('✔ purchases/order_test_failed_999 standardized.');

  // 3. Standardize order_test_processed_888
  const refundRef = db.collection('purchases').doc('order_test_processed_888');
  await refundRef.set({
    itemType: 'plan',
    planId: 'innovators',
    trackId: 'innovators',
    itemName: 'Mission Vikram: Innovators Program (Refunded)',
    purchasedAt: '2024-10-15T13:46:40.000Z',
    eventId: null,
  }, { merge: true });
  console.log('✔ purchases/order_test_processed_888 standardized.');
}

fixTestPurchasesAndUser().then(() => {
  console.log('All test fixtures aligned with canonical schema.');
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
