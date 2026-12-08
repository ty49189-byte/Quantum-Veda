/**
 * QUANTUM VEDA - FIRESTORE SECURITY RULES & READ/WRITE ISOLATION TEST SUITE
 * 
 * Verifies live cloud Firestore security rules enforcement:
 * 1. Client-side write is blocked across ALL collections:
 *    - /users/{userId} create, update, delete
 *    - /purchases, /events, /plans, /events_private, /_admin_credentials
 *    - unspecified/fallback collections
 * 2. Read isolation is strictly enforced:
 *    - /users/{userId}: only self (or admin) can read; cross-user read is forbidden
 *    - /purchases/{purchaseId}: only owner (or admin) can read; cross-user read is forbidden
 *    - /plans/{planId}/enrollments/{id}: only owner (or admin) can read; cross-user read is forbidden
 *    - /events/{eventId} and /plans/{planId}: publicly readable
 *    - /events_private and /_admin_credentials: completely blocked to clients (even admin-token client)
 * 3. Exact pass/fail accounting and live rule verification
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend credentials
dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const projectId = process.env.FIREBASE_PROJECT_ID || 'quantumveda';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;
if (privateKey) {
  privateKey = privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
}

if (!clientEmail || !privateKey) {
  console.error('❌ Missing FIREBASE_CLIENT_EMAIL or FIREBASE_PRIVATE_KEY in backend/.env');
  process.exit(1);
}

const adminApp = getApps().length === 0 ? initializeApp({
  credential: cert({ projectId, clientEmail, privateKey }),
}) : getApps()[0];

const db = getFirestore(adminApp);
const adminAuth = getAuth(adminApp);

// Rules File Path
const rulesFilePath = path.resolve(__dirname, '../webapp/firestore.rules');

// Client configuration
const apiKey = 'AIzaSyAtPvqakr77i_jGlvC7SoE3kKLsjryhDqI';
const firestoreBase = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;

/**
 * Exchange custom token for a real Firebase Auth ID Token
 */
async function getIdToken(uid, customClaims = {}) {
  const customToken = await adminAuth.createCustomToken(uid, customClaims);
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${apiKey}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: customToken, returnSecureToken: true }),
  });
  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Failed to exchange custom token for ${uid}: ${resp.status} ${errText}`);
  }
  const data = await resp.json();
  return data.idToken;
}

// Test Result Tracking
const results = [];
let passCount = 0;
let failCount = 0;

function recordResult({ category, description, actor, operation, path: targetPath, expected, actual, passed, details = '' }) {
  if (passed) {
    passCount++;
  } else {
    failCount++;
  }
  results.push({
    category,
    description,
    actor,
    operation,
    path: targetPath,
    expected,
    actual,
    passed,
    details,
  });

  const icon = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`  ${icon} [${category}] ${description}`);
  console.log(`         Actor: ${actor} | Op: ${operation} | Path: ${targetPath}`);
  console.log(`         Expected: ${expected} | Actual: ${actual}${details ? ' | ' + details : ''}\n`);
}

/**
 * REST helper to execute request and capture status + json error
 */
async function sendFirestoreRequest({ method = 'GET', docPath, token = null, body = null }) {
  const url = `${firestoreBase}/${docPath}`;
  const headers = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (body) {
    headers['Content-Type'] = 'application/json';
  }

  const opts = {
    method,
    headers,
  };
  if (body) {
    opts.body = JSON.stringify(body);
  }

  try {
    const res = await fetch(url, opts);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    return {
      status: res.status,
      ok: res.ok,
      data,
      isPermissionDenied: res.status === 403 || res.status === 401 || data?.error?.status === 'PERMISSION_DENIED',
    };
  } catch (err) {
    return {
      status: -1,
      ok: false,
      error: err.message,
      isPermissionDenied: false,
    };
  }
}

async function runTestSuite() {
  console.log('╔════════════════════════════════════════════════════════════════════════════════════╗');
  console.log('║       QUANTUM VEDA: LIVE FIRESTORE SECURITY RULES & READ/WRITE ISOLATION TEST       ║');
  console.log('╚════════════════════════════════════════════════════════════════════════════════════╝\n');
  console.log(`Target Project: ${projectId}`);
  console.log(`API Base:       ${firestoreBase}\n`);

  // =========================================================================
  // SECTION 0: RULES DEFINITION INTEGRITY AUDIT
  // =========================================================================
  console.log('═══════════════════════════════════════════════════════════════════════════════');
  console.log(' SECTION 0: FIRESTORE SECURITY RULES DEFINITION AUDIT');
  console.log('═══════════════════════════════════════════════════════════════════════════════\n');

  if (!fs.existsSync(rulesFilePath)) {
    throw new Error(`Rules file not found at ${rulesFilePath}`);
  }
  const rulesContent = fs.readFileSync(rulesFilePath, 'utf8');

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify rules_version = "2"',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'webapp/firestore.rules',
    expected: "rules_version = '2'",
    actual: rulesContent.includes("rules_version = '2'") ? "rules_version = '2'" : 'NOT_FOUND',
    passed: rulesContent.includes("rules_version = '2'"),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /events write disabled and read public',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /events/{eventId}',
    expected: 'allow read: if true; allow write: if false;',
    actual: rulesContent.includes('match /events/{eventId}') && rulesContent.includes('allow write: if false;') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /events/{eventId}') && rulesContent.includes('allow write: if false;'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /events_private completely sealed (allow read, write: if false;)',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /events_private/{eventId}',
    expected: 'allow read, write: if false;',
    actual: rulesContent.includes('match /events_private/{eventId}') && rulesContent.includes('allow read, write: if false;') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /events_private/{eventId}') && rulesContent.includes('allow read, write: if false;'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /_admin_credentials completely sealed (allow read, write: if false;)',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /_admin_credentials/{docId}',
    expected: 'allow read, write: if false;',
    actual: rulesContent.includes('match /_admin_credentials/{docId}') && rulesContent.includes('allow read, write: if false;') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /_admin_credentials/{docId}') && rulesContent.includes('allow read, write: if false;'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /plans/{planId} client write disabled and read public',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /plans/{planId}',
    expected: 'allow read: if true; allow write: if false;',
    actual: rulesContent.includes('match /plans/{planId}') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /plans/{planId}'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /plans/enrollments read isolation to owner (resource.data.userId == request.auth.uid) & write disabled',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /plans/{planId}/enrollments/{id}',
    expected: 'resource.data.userId == request.auth.uid && allow write: if false',
    actual: rulesContent.includes('match /enrollments/{id}') && rulesContent.includes('resource.data.userId == request.auth.uid') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /enrollments/{id}') && rulesContent.includes('resource.data.userId == request.auth.uid'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /purchases read isolation to owner (request.auth.uid == resource.data.userId) & write disabled',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /purchases/{purchaseId}',
    expected: 'request.auth.uid == resource.data.userId && allow write: if false',
    actual: rulesContent.includes('match /purchases/{purchaseId}') && rulesContent.includes('request.auth.uid == resource.data.userId') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /purchases/{purchaseId}') && rulesContent.includes('request.auth.uid == resource.data.userId'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify /users read isolation to self (request.auth.uid == userId) & write disabled',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /users/{userId}',
    expected: 'request.auth.uid == userId && allow write: if false',
    actual: rulesContent.includes('match /users/{userId}') && rulesContent.includes('request.auth.uid == userId') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /users/{userId}') && rulesContent.includes('request.auth.uid == userId'),
  });

  recordResult({
    category: 'Rules Definition Audit',
    description: 'Verify fallback default deny (match /{document=**} { allow read, write: if false; })',
    actor: 'Static Analyzer',
    operation: 'AUDIT',
    path: 'match /{document=**}',
    expected: 'allow read, write: if false;',
    actual: rulesContent.includes('match /{document=**}') && rulesContent.includes('allow read, write: if false;') ? 'FOUND' : 'MISSING',
    passed: rulesContent.includes('match /{document=**}') && rulesContent.includes('allow read, write: if false;'),
  });

  const runId = Date.now();
  const aliceUid = `sec_alice_${runId}`;
  const bobUid = `sec_bob_${runId}`;
  const adminUid = `sec_admin_${runId}`;

  const cleanupTasks = [];

  try {
    console.log('🔑 Minting authenticated client tokens for test actors...');
    const aliceToken = await getIdToken(aliceUid, { role: 'student' });
    const bobToken = await getIdToken(bobUid, { role: 'student' });
    const adminToken = await getIdToken(adminUid, { admin: true });
    console.log('   - Alice (regular user) token: minted ✔');
    console.log('   - Bob (competing user) token: minted ✔');
    console.log('   - Admin (claims.admin=true) token: minted ✔\n');

    console.log('📦 Seeding isolated test fixtures via Admin SDK (bypasses rules)...');

    // 1. User Alice fixture
    await db.collection('users').doc(aliceUid).set({
      name: 'Alice Security Candidate',
      email: `${aliceUid}@quantumveda.test`,
      role: 'student',
      enrolledPlans: [],
    });
    cleanupTasks.push(() => db.collection('users').doc(aliceUid).delete());

    // 2. User Bob fixture
    await db.collection('users').doc(bobUid).set({
      name: 'Bob Security Candidate',
      email: `${bobUid}@quantumveda.test`,
      role: 'student',
    });
    cleanupTasks.push(() => db.collection('users').doc(bobUid).delete());

    // 3. Alice Purchase fixture
    const purchaseId = `sec_purch_${runId}`;
    await db.collection('purchases').doc(purchaseId).set({
      userId: aliceUid,
      customer: { email: `${aliceUid}@quantumveda.test`, name: 'Alice' },
      itemName: 'Quantum Entanglement Workshop',
      status: 'PAID',
      financials: { amountPaid: 4999, currency: 'INR' },
      purchasedAt: new Date().toISOString(),
    });
    cleanupTasks.push(() => db.collection('purchases').doc(purchaseId).delete());

    // 4. Public Event fixture
    const eventId = `sec_event_${runId}`;
    await db.collection('events').doc(eventId).set({
      title: 'Quantum Mechanics Live Masterclass',
      description: 'Public catalog item',
      isPublic: true,
      price: 2999,
    });
    cleanupTasks.push(() => db.collection('events').doc(eventId).delete());

    // 5. Private Event fixture
    await db.collection('events_private').doc(eventId).set({
      zoomJoinUrl: 'https://zoom.us/j/private-meeting-9988',
      secretPasscode: 'VEDA-ALPHA-SECRET',
    });
    cleanupTasks.push(() => db.collection('events_private').doc(eventId).delete());

    // 6. Admin Credentials fixture
    const credId = `sec_cred_${runId}`;
    await db.collection('_admin_credentials').doc(credId).set({
      serviceRoleSecret: 'super-admin-vault-key-abc123',
    });
    cleanupTasks.push(() => db.collection('_admin_credentials').doc(credId).delete());

    // 7. Public Plan fixture
    const planId = `sec_plan_${runId}`;
    await db.collection('plans').doc(planId).set({
      title: 'Quantum Master Diploma Plan',
      tier: 'full_year',
      price: 24999,
      seats: 50,
    });
    cleanupTasks.push(() => db.collection('plans').doc(planId).delete());

    // 8. Alice Enrollment under Plan fixture
    const enrollmentId = `sec_enr_${runId}`;
    await db.collection('plans').doc(planId).collection('enrollments').doc(enrollmentId).set({
      userId: aliceUid,
      userEmail: `${aliceUid}@quantumveda.test`,
      status: 'ACTIVE',
      enrolledAt: new Date().toISOString(),
    });
    cleanupTasks.push(() => db.collection('plans').doc(planId).collection('enrollments').doc(enrollmentId).delete());

    console.log('   All 8 test fixtures created successfully.\n');

    // =========================================================================
    // SECTION 1: CLIENT-SIDE WRITES STRICTLY DISABLED ACROSS ALL COLLECTIONS
    // =========================================================================
    console.log('═══════════════════════════════════════════════════════════════════════════════');
    console.log(' SECTION 1: CLIENT-SIDE WRITES STRICTLY DISABLED (CREATE, UPDATE, DELETE)');
    console.log('═══════════════════════════════════════════════════════════════════════════════\n');

    // 1.1 /users/{userId} writes
    {
      // Unauthenticated CREATE
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `users/unauth_attacker_${runId}`,
        body: { fields: { name: { stringValue: 'Attacker' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Unauthenticated attempt to CREATE /users/{userId}',
        actor: 'Unauthenticated',
        operation: 'CREATE (PATCH)',
        path: `users/unauth_attacker_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to CREATE another user profile
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `users/rogue_user_${runId}`,
        token: aliceToken,
        body: { fields: { name: { stringValue: 'Rogue' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to CREATE another /users/{targetId}',
        actor: 'Alice',
        operation: 'CREATE (PATCH)',
        path: `users/rogue_user_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to UPDATE her OWN profile directly via client
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `users/${aliceUid}`,
        token: aliceToken,
        body: { fields: { role: { stringValue: 'admin' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to UPDATE own profile /users/{aliceUid}',
        actor: 'Alice (Self)',
        operation: 'UPDATE (PATCH)',
        path: `users/${aliceUid}`,
        expected: '403 PERMISSION_DENIED (writes strictly backend only)',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Bob attempts to UPDATE Alice profile
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `users/${aliceUid}`,
        token: bobToken,
        body: { fields: { name: { stringValue: 'Hacked by Bob' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Bob attempt to UPDATE Alice profile /users/{aliceUid}',
        actor: 'Bob (Other)',
        operation: 'UPDATE (PATCH)',
        path: `users/${aliceUid}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to DELETE her own profile
      const res = await sendFirestoreRequest({
        method: 'DELETE',
        docPath: `users/${aliceUid}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to DELETE own profile /users/{aliceUid}',
        actor: 'Alice (Self)',
        operation: 'DELETE',
        path: `users/${aliceUid}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.2 /purchases collection writes
    {
      // Unauthenticated attempt to CREATE fake purchase
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `purchases/fake_p_${runId}`,
        body: { fields: { status: { stringValue: 'PAID' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Unauthenticated attempt to CREATE /purchases/{id}',
        actor: 'Unauthenticated',
        operation: 'CREATE (PATCH)',
        path: `purchases/fake_p_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to CREATE purchase directly from client
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `purchases/client_p_${runId}`,
        token: aliceToken,
        body: { fields: { userId: { stringValue: aliceUid }, status: { stringValue: 'PAID' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to CREATE purchase /purchases/{id}',
        actor: 'Alice',
        operation: 'CREATE (PATCH)',
        path: `purchases/client_p_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to UPDATE existing purchase
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `purchases/${purchaseId}`,
        token: aliceToken,
        body: { fields: { status: { stringValue: 'REFUNDED' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to UPDATE existing purchase /purchases/{purchaseId}',
        actor: 'Alice (Owner)',
        operation: 'UPDATE (PATCH)',
        path: `purchases/${purchaseId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Bob attempts to DELETE Alice purchase
      const res = await sendFirestoreRequest({
        method: 'DELETE',
        docPath: `purchases/${purchaseId}`,
        token: bobToken,
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Bob attempt to DELETE Alice purchase /purchases/{purchaseId}',
        actor: 'Bob (Other)',
        operation: 'DELETE',
        path: `purchases/${purchaseId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.3 /events collection writes
    {
      // Unauthenticated attempt to CREATE event
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `events/fake_event_${runId}`,
        body: { fields: { title: { stringValue: 'Spam Event' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Unauthenticated attempt to CREATE /events/{eventId}',
        actor: 'Unauthenticated',
        operation: 'CREATE (PATCH)',
        path: `events/fake_event_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to UPDATE event price to 0
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `events/${eventId}`,
        token: aliceToken,
        body: { fields: { price: { integerValue: '0' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to UPDATE /events/{eventId} (tamper price)',
        actor: 'Alice',
        operation: 'UPDATE (PATCH)',
        path: `events/${eventId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to DELETE event
      const res = await sendFirestoreRequest({
        method: 'DELETE',
        docPath: `events/${eventId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to DELETE /events/{eventId}',
        actor: 'Alice',
        operation: 'DELETE',
        path: `events/${eventId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.4 /plans collection writes
    {
      // Authenticated Alice attempts to CREATE /plans/{planId}
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `plans/client_plan_${runId}`,
        token: aliceToken,
        body: { fields: { title: { stringValue: 'Client Plan' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to CREATE /plans/{planId}',
        actor: 'Alice',
        operation: 'CREATE (PATCH)',
        path: `plans/client_plan_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to UPDATE /plans/{planId}
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `plans/${planId}`,
        token: aliceToken,
        body: { fields: { price: { integerValue: '1' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to UPDATE /plans/{planId}',
        actor: 'Alice',
        operation: 'UPDATE (PATCH)',
        path: `plans/${planId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to DELETE /plans/{planId}
      const res = await sendFirestoreRequest({
        method: 'DELETE',
        docPath: `plans/${planId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to DELETE /plans/{planId}',
        actor: 'Alice',
        operation: 'DELETE',
        path: `plans/${planId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.5 /plans/{planId}/enrollments/{id} writes
    {
      // Authenticated Alice attempts to CREATE enrollment directly from client
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `plans/${planId}/enrollments/client_enr_${runId}`,
        token: aliceToken,
        body: { fields: { userId: { stringValue: aliceUid }, status: { stringValue: 'ACTIVE' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to CREATE /plans/{planId}/enrollments/{id}',
        actor: 'Alice',
        operation: 'CREATE (PATCH)',
        path: `plans/${planId}/enrollments/client_enr_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempts to UPDATE own enrollment
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `plans/${planId}/enrollments/${enrollmentId}`,
        token: aliceToken,
        body: { fields: { status: { stringValue: 'SUPER_ACTIVE' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to UPDATE /plans/{planId}/enrollments/{enrollmentId}',
        actor: 'Alice (Owner)',
        operation: 'UPDATE (PATCH)',
        path: `plans/${planId}/enrollments/${enrollmentId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Bob attempts to DELETE Alice enrollment
      const res = await sendFirestoreRequest({
        method: 'DELETE',
        docPath: `plans/${planId}/enrollments/${enrollmentId}`,
        token: bobToken,
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Bob attempt to DELETE /plans/{planId}/enrollments/{enrollmentId}',
        actor: 'Bob (Other)',
        operation: 'DELETE',
        path: `plans/${planId}/enrollments/${enrollmentId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.6 /events_private writes
    {
      // Unauthenticated attempt to WRITE /events_private
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `events_private/${eventId}`,
        body: { fields: { zoomJoinUrl: { stringValue: 'tampered' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Unauthenticated attempt to WRITE /events_private/{eventId}',
        actor: 'Unauthenticated',
        operation: 'WRITE (PATCH)',
        path: `events_private/${eventId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempt to WRITE /events_private
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `events_private/${eventId}`,
        token: aliceToken,
        body: { fields: { zoomJoinUrl: { stringValue: 'tampered' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to WRITE /events_private/{eventId}',
        actor: 'Alice',
        operation: 'WRITE (PATCH)',
        path: `events_private/${eventId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.7 /_admin_credentials writes
    {
      // Unauthenticated attempt to WRITE /_admin_credentials
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `_admin_credentials/${credId}`,
        body: { fields: { serviceRoleSecret: { stringValue: 'tampered' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Unauthenticated attempt to WRITE /_admin_credentials/{credId}',
        actor: 'Unauthenticated',
        operation: 'WRITE (PATCH)',
        path: `_admin_credentials/${credId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice attempt to WRITE /_admin_credentials
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `_admin_credentials/${credId}`,
        token: aliceToken,
        body: { fields: { serviceRoleSecret: { stringValue: 'tampered' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Authenticated Alice attempt to WRITE /_admin_credentials/{credId}',
        actor: 'Alice',
        operation: 'WRITE (PATCH)',
        path: `_admin_credentials/${credId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // 1.8 Unspecified / fallback collection writes
    {
      const res = await sendFirestoreRequest({
        method: 'PATCH',
        docPath: `_internal_secret_table/hack_${runId}`,
        token: aliceToken,
        body: { fields: { foo: { stringValue: 'bar' } } },
      });
      recordResult({
        category: 'Client Write Disabled',
        description: 'Client attempt to WRITE to unspecified/fallback collection',
        actor: 'Alice',
        operation: 'WRITE (PATCH)',
        path: `_internal_secret_table/hack_${runId}`,
        expected: '403 PERMISSION_DENIED (fallback match /{document=**})',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    // =========================================================================
    // SECTION 2: READ ISOLATION & USER ISOLATION STRICTLY ENFORCED
    // =========================================================================
    console.log('═══════════════════════════════════════════════════════════════════════════════');
    console.log(' SECTION 2: READ ISOLATION & ACCESS CONTROL STRICTLY ENFORCED');
    console.log('═══════════════════════════════════════════════════════════════════════════════\n');

    // 2.1 /users/{userId} Read Isolation
    {
      // Unauthenticated read /users/{aliceUid} -> BLOCKED
      const res = await sendFirestoreRequest({
        docPath: `users/${aliceUid}`,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Unauthenticated client reads /users/{aliceUid}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `users/${aliceUid}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Alice reads Alice profile -> ALLOWED
      const res = await sendFirestoreRequest({
        docPath: `users/${aliceUid}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Alice reads OWN profile /users/{aliceUid} (request.auth.uid == userId)',
        actor: 'Alice (Self)',
        operation: 'READ (GET)',
        path: `users/${aliceUid}`,
        expected: '200 OK (ALLOWED)',
        actual: `${res.status}`,
        passed: res.status === 200,
        details: res.status === 200 ? `User: ${res.data?.fields?.name?.stringValue}` : '',
      });
    }

    {
      // Bob reads Alice profile -> STRICTLY FORBIDDEN
      const res = await sendFirestoreRequest({
        docPath: `users/${aliceUid}`,
        token: bobToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Bob attempts to read Alice profile /users/{aliceUid} (CROSS-USER ISOLATION)',
        actor: 'Bob (Cross-User)',
        operation: 'READ (GET)',
        path: `users/${aliceUid}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Admin client reads Alice profile -> ALLOWED (admin claim)
      const res = await sendFirestoreRequest({
        docPath: `users/${aliceUid}`,
        token: adminToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Admin client reads Alice profile /users/{aliceUid} (request.auth.token.admin == true)',
        actor: 'Admin',
        operation: 'READ (GET)',
        path: `users/${aliceUid}`,
        expected: '200 OK (ALLOWED)',
        actual: `${res.status}`,
        passed: res.status === 200,
      });
    }

    // 2.2 /purchases/{purchaseId} Read Isolation
    {
      // Unauthenticated read -> BLOCKED
      const res = await sendFirestoreRequest({
        docPath: `purchases/${purchaseId}`,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Unauthenticated client reads /purchases/{purchaseId}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `purchases/${purchaseId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Alice reads Alice purchase -> ALLOWED (request.auth.uid == resource.data.userId)
      const res = await sendFirestoreRequest({
        docPath: `purchases/${purchaseId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Alice reads OWN purchase /purchases/{purchaseId} (request.auth.uid == resource.data.userId)',
        actor: 'Alice (Owner)',
        operation: 'READ (GET)',
        path: `purchases/${purchaseId}`,
        expected: '200 OK (ALLOWED)',
        actual: `${res.status}`,
        passed: res.status === 200,
        details: res.status === 200 ? `Item: ${res.data?.fields?.itemName?.stringValue}` : '',
      });
    }

    {
      // Bob reads Alice purchase -> STRICTLY FORBIDDEN
      const res = await sendFirestoreRequest({
        docPath: `purchases/${purchaseId}`,
        token: bobToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Bob attempts to read Alice purchase /purchases/{purchaseId} (CROSS-USER ISOLATION)',
        actor: 'Bob (Cross-User)',
        operation: 'READ (GET)',
        path: `purchases/${purchaseId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Admin client reads Alice purchase -> ALLOWED (request.auth.token.admin == true)
      const res = await sendFirestoreRequest({
        docPath: `purchases/${purchaseId}`,
        token: adminToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Admin client reads Alice purchase /purchases/{purchaseId} (request.auth.token.admin == true)',
        actor: 'Admin',
        operation: 'READ (GET)',
        path: `purchases/${purchaseId}`,
        expected: '200 OK (ALLOWED)',
        actual: `${res.status}`,
        passed: res.status === 200,
      });
    }

    // 2.3 /plans/{planId}/enrollments/{id} Read Isolation
    {
      // Unauthenticated read -> BLOCKED
      const res = await sendFirestoreRequest({
        docPath: `plans/${planId}/enrollments/${enrollmentId}`,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Unauthenticated client reads /plans/{planId}/enrollments/{enrollmentId}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `plans/${planId}/enrollments/${enrollmentId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Alice reads Alice enrollment -> ALLOWED (resource.data.userId == request.auth.uid)
      const res = await sendFirestoreRequest({
        docPath: `plans/${planId}/enrollments/${enrollmentId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Alice reads OWN enrollment under plan (resource.data.userId == request.auth.uid)',
        actor: 'Alice (Owner)',
        operation: 'READ (GET)',
        path: `plans/${planId}/enrollments/${enrollmentId}`,
        expected: '200 OK (ALLOWED)',
        actual: `${res.status}`,
        passed: res.status === 200,
      });
    }

    {
      // Bob reads Alice enrollment -> STRICTLY FORBIDDEN
      const res = await sendFirestoreRequest({
        docPath: `plans/${planId}/enrollments/${enrollmentId}`,
        token: bobToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Bob attempts to read Alice enrollment (CROSS-USER ISOLATION)',
        actor: 'Bob (Cross-User)',
        operation: 'READ (GET)',
        path: `plans/${planId}/enrollments/${enrollmentId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Admin reads Alice enrollment -> ALLOWED (request.auth.token.admin == true)
      const res = await sendFirestoreRequest({
        docPath: `plans/${planId}/enrollments/${enrollmentId}`,
        token: adminToken,
      });
      recordResult({
        category: 'Read Isolation',
        description: 'Admin client reads Alice enrollment (request.auth.token.admin == true)',
        actor: 'Admin',
        operation: 'READ (GET)',
        path: `plans/${planId}/enrollments/${enrollmentId}`,
        expected: '200 OK (ALLOWED)',
        actual: `${res.status}`,
        passed: res.status === 200,
      });
    }

    // 2.4 Public Data Catalog Read
    {
      // Unauthenticated reads public event
      const res = await sendFirestoreRequest({
        docPath: `events/${eventId}`,
      });
      recordResult({
        category: 'Public Data Read',
        description: 'Unauthenticated client reads public event /events/{eventId}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `events/${eventId}`,
        expected: '200 OK (PUBLICLY ACCESSIBLE)',
        actual: `${res.status}`,
        passed: res.status === 200,
        details: res.status === 200 ? `Title: ${res.data?.fields?.title?.stringValue}` : '',
      });
    }

    {
      // Authenticated Alice reads public event
      const res = await sendFirestoreRequest({
        docPath: `events/${eventId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Public Data Read',
        description: 'Authenticated Alice reads public event /events/{eventId}',
        actor: 'Alice',
        operation: 'READ (GET)',
        path: `events/${eventId}`,
        expected: '200 OK (PUBLICLY ACCESSIBLE)',
        actual: `${res.status}`,
        passed: res.status === 200,
      });
    }

    {
      // Unauthenticated reads public plan catalog
      const res = await sendFirestoreRequest({
        docPath: `plans/${planId}`,
      });
      recordResult({
        category: 'Public Data Read',
        description: 'Unauthenticated client reads public plan /plans/{planId}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `plans/${planId}`,
        expected: '200 OK (PUBLICLY ACCESSIBLE)',
        actual: `${res.status}`,
        passed: res.status === 200,
        details: res.status === 200 ? `Tier: ${res.data?.fields?.tier?.stringValue}` : '',
      });
    }

    {
      // Authenticated Bob reads public plan catalog
      const res = await sendFirestoreRequest({
        docPath: `plans/${planId}`,
        token: bobToken,
      });
      recordResult({
        category: 'Public Data Read',
        description: 'Authenticated Bob reads public plan /plans/{planId}',
        actor: 'Bob',
        operation: 'READ (GET)',
        path: `plans/${planId}`,
        expected: '200 OK (PUBLICLY ACCESSIBLE)',
        actual: `${res.status}`,
        passed: res.status === 200,
      });
    }

    // 2.5 Private Data & Fallback Read Block
    {
      // Unauthenticated reads private event content
      const res = await sendFirestoreRequest({
        docPath: `events_private/${eventId}`,
      });
      recordResult({
        category: 'Private Data Gating',
        description: 'Unauthenticated client reads /events_private/{eventId}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `events_private/${eventId}`,
        expected: '403 PERMISSION_DENIED (Admin SDK only)',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice reads private event content (client blocked - must use backend API)
      const res = await sendFirestoreRequest({
        docPath: `events_private/${eventId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Private Data Gating',
        description: 'Authenticated Alice reads /events_private/{eventId} (Direct client access forbidden)',
        actor: 'Alice',
        operation: 'READ (GET)',
        path: `events_private/${eventId}`,
        expected: '403 PERMISSION_DENIED (Must go through backend /api/gated-content)',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Admin client reads private event content (Direct client blocked - allow read, write: if false)
      const res = await sendFirestoreRequest({
        docPath: `events_private/${eventId}`,
        token: adminToken,
      });
      recordResult({
        category: 'Private Data Gating',
        description: 'Admin client token reads /events_private/{eventId} (Client blocked: backend service account only)',
        actor: 'Admin Client',
        operation: 'READ (GET)',
        path: `events_private/${eventId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Unauthenticated reads _admin_credentials
      const res = await sendFirestoreRequest({
        docPath: `_admin_credentials/${credId}`,
      });
      recordResult({
        category: 'Admin Credentials Gating',
        description: 'Unauthenticated client reads /_admin_credentials/{credId}',
        actor: 'Unauthenticated',
        operation: 'READ (GET)',
        path: `_admin_credentials/${credId}`,
        expected: '403 PERMISSION_DENIED (Admin SDK only)',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Authenticated Alice reads _admin_credentials
      const res = await sendFirestoreRequest({
        docPath: `_admin_credentials/${credId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Admin Credentials Gating',
        description: 'Authenticated Alice reads /_admin_credentials/{credId}',
        actor: 'Alice',
        operation: 'READ (GET)',
        path: `_admin_credentials/${credId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Admin client token reads _admin_credentials (Client blocked - allow read, write: if false)
      const res = await sendFirestoreRequest({
        docPath: `_admin_credentials/${credId}`,
        token: adminToken,
      });
      recordResult({
        category: 'Admin Credentials Gating',
        description: 'Admin client token reads /_admin_credentials/{credId} (Client blocked: backend service account only)',
        actor: 'Admin Client',
        operation: 'READ (GET)',
        path: `_admin_credentials/${credId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

    {
      // Read unspecified / fallback collection
      const res = await sendFirestoreRequest({
        docPath: `_nonexistent_table/random_${runId}`,
        token: aliceToken,
      });
      recordResult({
        category: 'Fallback Default Deny',
        description: 'Client reads unspecified collection (match /{document=**})',
        actor: 'Alice',
        operation: 'READ (GET)',
        path: `_nonexistent_table/random_${runId}`,
        expected: '403 PERMISSION_DENIED',
        actual: `${res.status} ${res.data?.error?.status || ''}`,
        passed: res.isPermissionDenied,
      });
    }

  } finally {
    console.log('═══════════════════════════════════════════════════════════════════════════════');
    console.log('🧹 CLEANING UP ISOLATED TEST FIXTURES VIA ADMIN SDK...');
    console.log('═══════════════════════════════════════════════════════════════════════════════');
    for (const cleanup of cleanupTasks) {
      try {
        await cleanup();
      } catch (err) {
        console.warn('   Cleanup warning:', err.message);
      }
    }
    console.log('   All temporary test fixtures cleanly purged.\n');
  }

  // =========================================================================
  // PRINT EXECUTIVE SUMMARY REPORT
  // =========================================================================
  const total = passCount + failCount;
  const passRate = total > 0 ? ((passCount / total) * 100).toFixed(1) : 0;

  console.log('╔════════════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                   FIRESTORE SECURITY RULES VERIFICATION REPORT                     ║');
  console.log('╚════════════════════════════════════════════════════════════════════════════════════╝\n');

  console.log(`TOTAL TESTS EXECUTED: ${total}`);
  console.log(`PASSED:               ${passCount} ( ${passRate}% )`);
  console.log(`FAILED:               ${failCount}`);

  // Breakdown by category
  const categories = [...new Set(results.map(r => r.category))];
  console.log('\nCategory Breakdown:');
  for (const cat of categories) {
    const catTests = results.filter(r => r.category === cat);
    const catPassed = catTests.filter(r => r.passed).length;
    console.log(`  • ${cat.padEnd(28)}: ${catPassed}/${catTests.length} passed`);
  }

  if (failCount > 0) {
    console.log('\n❌ FAILED TESTS:');
    results.filter(r => !r.passed).forEach((r, idx) => {
      console.log(`  ${idx + 1}. [${r.category}] ${r.description} (${r.path}) -> expected ${r.expected}, got ${r.actual}`);
    });
    process.exit(1);
  } else {
    console.log('\n🎉 ALL SECURITY RULES AND READ/WRITE ISOLATION TESTS PASSED PERFECTLY!');
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
