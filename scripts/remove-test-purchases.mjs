#!/usr/bin/env node

/**
 * Quantum Veda - Remove Purchase Records for Test User
 * 
 * Target Account:
 * - Email: test.cadet@quantumveda.in
 * 
 * Operations:
 * 1. Locate test cadet user in Firebase Auth to resolve UID
 * 2. Query and delete all documents in `purchases` collection matching:
 *    - userId == uid
 *    - customer.email == test.cadet@quantumveda.in
 *    - Document ID order_seed_{uid}_*
 * 3. Update Firestore `users/{uid}`:
 *    - activePlan -> null
 *    - purchasedPlans -> []
 *    - registeredEvents -> []
 * 4. Verify 0 purchase records remain
 */

import admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Load environment configuration
const candidateEnvFiles = [
  path.join(rootDir, 'backend', '.env'),
  path.join(rootDir, '.env'),
  path.join(rootDir, 'webapp', '.env.local'),
];

for (const envPath of candidateEnvFiles) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

const projectId = process.env.FIREBASE_PROJECT_ID || 'quantumveda';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;

if (privateKey) {
  privateKey = privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
}

if (!projectId || !clientEmail || !privateKey) {
  console.error('❌ Error: Missing Firebase credentials in environment.');
  process.exit(1);
}

// 2. Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
    projectId,
  });
}

const auth = admin.auth();
const db = admin.firestore();

const TARGET_EMAIL = 'test.cadet@quantumveda.in';

async function removeTestPurchases() {
  console.log('╔════════════════════════════════════════════════════════════════════════╗');
  console.log('║       QUANTUM VEDA: REMOVE TEST CADET PURCHASE RECORDS                 ║');
  console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

  console.log(`[lookup] Searching for user: ${TARGET_EMAIL}...`);
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(TARGET_EMAIL);
    console.log(`[lookup] Found user: UID = ${userRecord.uid}`);
  } catch (err) {
    console.error(`❌ User ${TARGET_EMAIL} not found in Firebase Auth:`, err.message);
    process.exit(1);
  }

  const uid = userRecord.uid;

  // Query 1: purchases where userId == uid
  const purchasesByUserIdSnap = await db.collection('purchases').where('userId', '==', uid).get();
  
  // Query 2: purchases where customer.email == TARGET_EMAIL
  const purchasesByEmailSnap = await db.collection('purchases').where('customer.email', '==', TARGET_EMAIL).get();

  // Query 3: direct doc by seeded ID
  const directSeedDocRef = db.collection('purchases').doc(`order_seed_${uid}_learners`);
  const directSeedDocSnap = await directSeedDocRef.get();

  // Consolidate unique document references to delete
  const docsToDelete = new Map();

  purchasesByUserIdSnap.forEach((doc) => {
    docsToDelete.set(doc.id, { docRef: doc.ref, data: doc.data() });
  });

  purchasesByEmailSnap.forEach((doc) => {
    docsToDelete.set(doc.id, { docRef: doc.ref, data: doc.data() });
  });

  if (directSeedDocSnap.exists) {
    docsToDelete.set(directSeedDocSnap.id, { docRef: directSeedDocRef, data: directSeedDocSnap.data() });
  }

  console.log(`\n[purchases] Found ${docsToDelete.size} purchase record(s) for test user.`);

  if (docsToDelete.size > 0) {
    const batch = db.batch();
    for (const [id, item] of docsToDelete.entries()) {
      console.log(`   - Deleting purchase doc: ${id} (Plan/Item: ${item.data.planId || item.data.itemName || 'N/A'}, Status: ${item.data.status})`);
      batch.delete(item.docRef);
    }
    await batch.commit();
    console.log(`✅ [purchases] Successfully deleted all ${docsToDelete.size} purchase record(s) from 'purchases' collection.`);
  } else {
    console.log(`ℹ️ [purchases] No purchase records found to delete.`);
  }

  // Update user document in `users/{uid}`
  console.log(`\n[users] Updating user profile document (users/${uid})...`);
  const userDocRef = db.collection('users').doc(uid);
  const userDocSnap = await userDocRef.get();

  if (userDocSnap.exists) {
    const prevData = userDocSnap.data();
    console.log(`   - Previous activePlan:      ${prevData.activePlan}`);
    console.log(`   - Previous purchasedPlans:  ${JSON.stringify(prevData.purchasedPlans)}`);
    console.log(`   - Previous registeredEvents:${JSON.stringify(prevData.registeredEvents)}`);

    await userDocRef.update({
      activePlan: admin.firestore.FieldValue.delete(),
      purchasedPlans: [],
      registeredEvents: [],
      updatedAt: new Date().toISOString(),
    });
    console.log(`✅ [users] Reset activePlan, cleared purchasedPlans and registeredEvents in users/${uid}.`);
  } else {
    console.log(`ℹ️ [users] Document users/${uid} does not exist.`);
  }

  // Verification step
  console.log(`\n--- Verification Sweep ---`);
  const verifyUserIdSnap = await db.collection('purchases').where('userId', '==', uid).get();
  const verifyEmailSnap = await db.collection('purchases').where('customer.email', '==', TARGET_EMAIL).get();
  const verifyUserDocSnap = await userDocRef.get();
  const updatedUserData = verifyUserDocSnap.data();

  console.log(`   - Purchases matching userId == ${uid}: ${verifyUserIdSnap.size}`);
  console.log(`   - Purchases matching customer.email:    ${verifyEmailSnap.size}`);
  console.log(`   - User activePlan:                     ${updatedUserData?.activePlan || '(none)'}`);
  console.log(`   - User purchasedPlans count:           ${updatedUserData?.purchasedPlans?.length || 0}`);

  if (verifyUserIdSnap.size === 0 && verifyEmailSnap.size === 0 && (!updatedUserData?.purchasedPlans || updatedUserData.purchasedPlans.length === 0)) {
    console.log(`\n🎉 SUCCESS: All purchase records of test user have been completely removed!`);
  } else {
    console.error(`\n❌ WARNING: Some purchase artifacts could not be cleared.`);
    process.exit(1);
  }
}

removeTestPurchases()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal execution error:', err);
    process.exit(1);
  });
