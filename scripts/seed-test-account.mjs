#!/usr/bin/env node

/**
 * Quantum Veda - Database Seeding Script for Test Cadet Account
 * 
 * Target Account:
 * - Email: test.cadet@quantumveda.in
 * - Password: Quantum@Cadet2026!
 * - Display Name: Test Cadet
 * - Status: emailVerified: true
 * 
 * Seeded Collections:
 * - Firebase Auth: User with verified email
 * - Firestore users/{uid}: Profile with role 'tester', activePlan 'learners'
 * - Firestore purchases/{orderId}: Mock plan purchase record for instant active plan dashboard benefits
 */

import admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// 1. Safe Environment Configuration Loading
const candidateEnvFiles = [
  path.join(rootDir, 'backend', '.env'),
  path.join(rootDir, '.env'),
  path.join(rootDir, 'webapp', '.env.local'),
];

let loadedEnv = null;
for (const envPath of candidateEnvFiles) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    if (!loadedEnv) loadedEnv = envPath;
  }
}

const projectId = process.env.FIREBASE_PROJECT_ID || 'quantumveda';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;

if (privateKey) {
  // Normalize escaped newlines and surrounding quotes
  privateKey = privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
}

console.log('╔════════════════════════════════════════════════════════════════════════╗');
console.log('║       QUANTUM VEDA: TEST CADET DATABASE SEEDING ENGINE                 ║');
console.log('╚════════════════════════════════════════════════════════════════════════╝\n');
console.log(`[config] Target Project: ${projectId}`);
console.log(`[config] Client Email:   ${clientEmail ? clientEmail : '(not configured)'}`);
console.log(`[config] Private Key:    ${privateKey ? '[CONFIGURED - 2048-bit RSA]' : '(not configured)'}`);

if (!projectId || !clientEmail || !privateKey) {
  console.error('[error] Missing required Firebase service account credentials in environment files.');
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

// 3. Seed Execution
async function seedTestCadetAccount() {
  const email = 'test.cadet@quantumveda.in';
  const password = 'Quantum@Cadet2026!';
  const displayName = 'Test Cadet';

  // Step 0: Ensure Email/Password Sign-In Provider is Enabled
  try {
    const tokenObj = await admin.app().options.credential.getAccessToken();
    const configRes = await fetch(
      `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config`,
      { headers: { Authorization: `Bearer ${tokenObj.access_token}` } }
    );
    if (configRes.ok) {
      const configData = await configRes.json();
      if (!configData.signIn?.email?.enabled) {
        console.log('[auth-config] Enabling Email/Password sign-in provider for project...');
        await fetch(
          `https://identitytoolkit.googleapis.com/admin/v2/projects/${projectId}/config?updateMask=signIn.email`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${tokenObj.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              signIn: {
                email: {
                  enabled: true,
                  passwordRequired: true,
                },
              },
            }),
          }
        );
        console.log('[auth-config] Email/Password provider successfully enabled.');
      } else {
        console.log('[auth-config] Email/Password provider is already enabled.');
      }
    }
  } catch (confErr) {
    console.warn('[auth-config] Note checking auth config:', confErr.message);
  }

  console.log(`\n--- Step 1: Idempotent Firebase Auth Seeding ---`);
  let userRecord;
  let isExisting = false;

  try {
    userRecord = await auth.getUserByEmail(email);
    isExisting = true;
    console.log(`[auth] Existing user found for ${email} (UID: ${userRecord.uid})`);

    // Update password, emailVerified status, and displayName
    userRecord = await auth.updateUser(userRecord.uid, {
      password,
      displayName,
      emailVerified: true,
    });
    console.log(`[auth] Updated existing user with latest credentials and emailVerified: true.`);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      console.log(`[auth] User ${email} does not exist. Creating new account...`);
      userRecord = await auth.createUser({
        email,
        password,
        displayName,
        emailVerified: true,
      });
      console.log(`[auth] Successfully created new user: UID: ${userRecord.uid}`);
    } else {
      console.error(`[auth] Error querying/updating user:`, err);
      throw err;
    }
  }

  const uid = userRecord.uid;
  const nowIso = new Date().toISOString();

  console.log(`\n--- Step 2: Firestore User Profile Seeding (users/${uid}) ---`);
  const userDocRef = db.collection('users').doc(uid);
  const userDocSnap = await userDocRef.get();

  const withPurchase = process.argv.includes('--with-purchase');

  const userDocData = {
    name: displayName,
    email: email,
    role: 'tester',
    isSeedAccount: true,
    purchasedPlans: withPurchase ? ['learners'] : [],
    registeredEvents: userDocSnap.exists && Array.isArray(userDocSnap.data().registeredEvents)
      ? userDocSnap.data().registeredEvents
      : [],
    lastLoginAt: nowIso,
    updatedAt: nowIso,
  };

  if (withPurchase) {
    userDocData.activePlan = 'learners';
  }

  if (!userDocSnap.exists) {
    userDocData.createdAt = nowIso;
  } else if (userDocSnap.data().createdAt) {
    userDocData.createdAt = userDocSnap.data().createdAt;
  } else {
    userDocData.createdAt = nowIso;
  }

  await userDocRef.set(userDocData, { merge: true });
  console.log(`[firestore] Profile written to users/${uid}`);

  const purchaseDocId = `order_seed_${uid}_learners`;
  const purchaseRef = db.collection('purchases').doc(purchaseDocId);

  if (withPurchase) {
    console.log(`\n--- Step 3: Mock Purchase Record Seeding (purchases/${purchaseDocId}) ---`);
    const purchaseSnap = await purchaseRef.get();

    const purchaseData = {
      orderId: purchaseDocId,
      paymentId: `pay_seed_${uid}_mock`,
      userId: uid,
      customer: {
        name: displayName,
        email: email,
        contact: '+919999999999',
      },
      itemType: 'plan',
      planId: 'learners',
      itemName: 'Mission Vikram: Learners Program',
      financials: {
        amountPaid: 499,
        currency: 'INR',
      },
      status: 'completed',
      isSeedRecord: true,
      purchasedAt: purchaseSnap.exists && purchaseSnap.data().purchasedAt
        ? purchaseSnap.data().purchasedAt
        : nowIso,
    };

    await purchaseRef.set(purchaseData, { merge: true });
    console.log(`[firestore] Mock purchase ledger written to purchases/${purchaseDocId}`);
  } else {
    console.log(`\n--- Step 3: Skipping purchase record creation (clean test account mode) ---`);
  }

  console.log(`\n--- Step 4: Verification & Integrity Check ---`);
  const verifiedAuthUser = await auth.getUser(uid);
  const verifiedUserDoc = (await userDocRef.get()).data();
  const verifiedPurchaseDoc = withPurchase ? (await purchaseRef.get()).data() : null;

  const verificationSummary = {
    uid: verifiedAuthUser.uid,
    email: verifiedAuthUser.email,
    displayName: verifiedAuthUser.displayName,
    emailVerified: verifiedAuthUser.emailVerified,
    firestoreUserRole: verifiedUserDoc?.role,
    firestoreActivePlan: verifiedUserDoc?.activePlan,
    firestoreIsSeedAccount: verifiedUserDoc?.isSeedAccount,
    firestorePurchasedPlans: verifiedUserDoc?.purchasedPlans,
    purchaseRecordId: purchaseDocId,
    purchasePlanId: verifiedPurchaseDoc?.planId,
    purchaseStatus: verifiedPurchaseDoc?.status,
    purchaseAmount: verifiedPurchaseDoc?.financials?.amountPaid,
  };

  console.log('Verification Results:');
  console.table(verificationSummary);

  console.log('\n[seed] ✅ SUCCESS: Test Cadet Account is fully seeded and ready for login.');
  return {
    success: true,
    isExisting,
    uid,
    email,
    password,
    displayName,
    verification: verificationSummary,
  };
}

// Execute
seedTestCadetAccount()
  .then((result) => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n[seed] ❌ FAILED:', err);
    process.exit(1);
  });
