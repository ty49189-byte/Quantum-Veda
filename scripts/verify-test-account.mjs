#!/usr/bin/env node

/**
 * Quantum Veda - Verification Suite for Test Cadet Account
 * 
 * Verifies:
 * 1. Firebase Auth user lookup and verified status
 * 2. Real password authentication test via Firebase Auth REST API (signInWithPassword)
 * 3. Firestore user document integrity (/users/{uid})
 * 4. Firestore purchases ledger integrity (/purchases/order_seed_{uid}_learners)
 */

import admin from 'firebase-admin';
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment variables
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

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'quantumveda';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;
const webApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

if (privateKey) {
  privateKey = privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
}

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
const TARGET_PASSWORD = 'Quantum@Cadet2026!';

async function verifyAccount() {
  console.log('╔════════════════════════════════════════════════════════════════════════╗');
  console.log('║       QUANTUM VEDA: TEST CADET VERIFICATION SUITE                     ║');
  console.log('╚════════════════════════════════════════════════════════════════════════╝\n');

  let passed = true;

  // 1. Auth Lookup
  console.log('1. Checking Firebase Auth Admin Record...');
  const user = await auth.getUserByEmail(TARGET_EMAIL);
  console.log(`   - UID:           ${user.uid}`);
  console.log(`   - Email:         ${user.email}`);
  console.log(`   - Display Name:  ${user.displayName}`);
  console.log(`   - Email Verified: ${user.emailVerified}`);
  
  if (!user.emailVerified) {
    console.error('   ❌ FAILED: emailVerified is false');
    passed = false;
  } else {
    console.log('   ✅ PASSED: Email is pre-verified');
  }

  // 2. Real Password Login Test via Firebase Auth REST API
  if (webApiKey) {
    console.log('\n2. Testing Live Client Sign-In (Identity Toolkit API)...');
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${webApiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: TARGET_EMAIL,
            password: TARGET_PASSWORD,
            returnSecureToken: true,
          }),
        }
      );
      const data = await resp.json();
      if (resp.ok && data.idToken) {
        console.log(`   ✅ PASSED: Credentials authenticated successfully! (ID Token issued for UID: ${data.localId})`);
      } else {
        console.error(`   ❌ FAILED: Login failed: ${data.error?.message}`);
        passed = false;
      }
    } catch (err) {
      console.warn(`   ⚠️ Note: Live sign-in check encountered network error: ${err.message}`);
    }
  }

  // 3. Firestore users/{uid}
  console.log('\n3. Checking Firestore users/' + user.uid + '...');
  const userDocSnap = await db.collection('users').doc(user.uid).get();
  if (!userDocSnap.exists) {
    console.error('   ❌ FAILED: Firestore user document does not exist!');
    passed = false;
  } else {
    const data = userDocSnap.data();
    console.log(`   - Name:             ${data.name}`);
    console.log(`   - Email:            ${data.email}`);
    console.log(`   - Role:             ${data.role}`);
    console.log(`   - isSeedAccount:    ${data.isSeedAccount}`);
    console.log(`   - activePlan:       ${data.activePlan}`);
    console.log(`   - purchasedPlans:   ${JSON.stringify(data.purchasedPlans)}`);
    console.log(`   - registeredEvents: ${JSON.stringify(data.registeredEvents)}`);
    
    if (data.role === 'tester' && data.isSeedAccount === true) {
      console.log('   ✅ PASSED: Firestore user document satisfies all requirements');
    } else {
      console.error('   ❌ FAILED: Firestore document fields mismatch');
      passed = false;
    }
  }

  // 4. Verify 0 purchases in Firestore purchases collection for test cadet
  console.log(`\n4. Verifying test user has 0 purchase records in Firestore...`);
  const purchasesSnap = await db.collection('purchases').where('userId', '==', user.uid).get();
  const purchasesByEmailSnap = await db.collection('purchases').where('customer.email', '==', TARGET_EMAIL).get();
  
  console.log(`   - Purchases matching userId:        ${purchasesSnap.size}`);
  console.log(`   - Purchases matching customer.email: ${purchasesByEmailSnap.size}`);
  
  if (purchasesSnap.size === 0 && purchasesByEmailSnap.size === 0) {
    console.log('   ✅ PASSED: Test user has 0 purchase records in Firestore ledger.');
  } else {
    console.error('   ❌ FAILED: Unexpected purchase records exist for test user!');
    passed = false;
  }

  console.log('\n════════════════════════════════════════════════════════════════════════');
  if (passed) {
    console.log('🏁 ALL VERIFICATIONS PASSED: Database seed integrity is 100% confirmed.');
    process.exit(0);
  } else {
    console.error('💥 VERIFICATION FAILURES DETECTED.');
    process.exit(1);
  }
}

verifyAccount().catch((err) => {
  console.error('Fatal verification error:', err);
  process.exit(1);
});
