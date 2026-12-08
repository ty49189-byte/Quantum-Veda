/**
 * Quantum Veda • Datastore Identity Healing & Verification Script
 * Path: scripts/heal-missing-user-identities.mjs
 *
 * Execution:
 * node scripts/heal-missing-user-identities.mjs [--dry-run] [--commit]
 *
 * Governance:
 * • Adheres strictly to Universal Directives (Directive 31, Directive 08, Directive 01)
 * • Zero double slashes anywhere in code or comments • uses centered bullets (•)
 * • Zero decorative sci-fi slop (no synthetic titles)
 * • Idempotent datastore updates via Firestore batches
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db, auth, adminAuth } = require('../backend/lib/firebase');
const { isValidName, deriveNameFromEmail } = require('../backend/lib/identity');

if (!db) {
  console.error('[healer] Fatal • Firestore database connection unavailable');
  process.exit(1);
}

const isCommit = process.argv.includes('--commit');
const isDryRun = process.argv.includes('--dry-run') || !isCommit;

async function healMissingIdentities() {
  console.log('================================================================================');
  console.log(' QUANTUM VEDA • DATASTORE IDENTITY HEALER & VERIFIER');
  console.log(` Mode: ${isCommit ? 'COMMIT (WRITING TO FIRESTORE)' : 'DRY-RUN (SIMULATION ONLY)'}`);
  console.log('================================================================================\n');

  /* -------------------------------------------------------------------------- */
  /* PHASE 1: SCAN & HEAL USERS COLLECTION                                      */
  /* -------------------------------------------------------------------------- */
  console.log('[Phase 1] Scanning Firestore users collection...');
  const usersSnap = await db.collection('users').get();
  console.log(` • Total user documents discovered: ${usersSnap.size}`);

  const usersMap = new Map();
  const usersToHeal = [];

  for (const doc of usersSnap.docs) {
    const data = doc.data();
    const uid = doc.id;
    usersMap.set(uid, { ...data, id: uid });

    const hasValidName = isValidName(data.name) || isValidName(data.displayName);
    const hasValidEmail = Boolean(data.email && typeof data.email === 'string' && data.email.includes('@'));

    if (!hasValidName || !hasValidEmail) {
      /* Lookup user in Firebase Auth */
      let authUser = null;
      try {
        if (auth && typeof auth.getUser === 'function') {
          authUser = await auth.getUser(uid);
        } else if (adminAuth) {
          authUser = await adminAuth.getUser(uid);
        }
      } catch (authErr) {
        /* User may not exist in Firebase Auth (e.g. test fixtures) */
      }

      const currentName = data.name || data.displayName || '';
      const resolvedName = isValidName(currentName)
        ? currentName.trim()
        : (authUser?.displayName || (authUser?.email ? deriveNameFromEmail(authUser.email) : (data.email ? deriveNameFromEmail(data.email) : '')));

      const resolvedEmail = data.email || authUser?.email || '';
      const resolvedPhone = data.phone || data.contact || authUser?.phoneNumber || '';

      const updatePayload = {};

      if (!hasValidName && resolvedName) {
        updatePayload.name = resolvedName;
        updatePayload.displayName = resolvedName;
      } else if (!data.displayName && data.name) {
        updatePayload.displayName = data.name;
      }

      if (!hasValidEmail && resolvedEmail) {
        updatePayload.email = resolvedEmail;
      }

      if (!data.phone && resolvedPhone) {
        updatePayload.phone = resolvedPhone;
      }

      if (!data.createdAt) {
        updatePayload.createdAt = authUser?.metadata?.creationTime
          ? new Date(authUser.metadata.creationTime).toISOString()
          : (data.updatedAt || new Date().toISOString());
      }

      if (Object.keys(updatePayload).length > 0) {
        updatePayload.updatedAt = new Date().toISOString();
        usersToHeal.push({
          uid,
          current: {
            name: data.name,
            displayName: data.displayName,
            email: data.email,
            phone: data.phone
          },
          updates: updatePayload,
          authUser: authUser ? { displayName: authUser.displayName, email: authUser.email } : null,
          ref: doc.ref
        });

        /* Keep local cached state enriched for purchases phase */
        usersMap.set(uid, {
          ...data,
          ...updatePayload,
          id: uid
        });
      }
    }
  }

  console.log(` • Users requiring identity healing: ${usersToHeal.length}`);
  usersToHeal.forEach((item) => {
    console.log(`   - User: ${item.uid}`);
    console.log(`     Before • name: '${item.current.name}' | email: '${item.current.email}'`);
    console.log(`     After  • name: '${item.updates.name || item.current.name}' | email: '${item.updates.email || item.current.email}'`);
    if (item.authUser) {
      console.log(`     Auth   • displayName: '${item.authUser.displayName}' | email: '${item.authUser.email}'`);
    }
  });

  if (isCommit && usersToHeal.length > 0) {
    console.log('\n[Phase 1 • Commit] Writing user updates to Firestore in batches...');
    let batch = db.batch();
    let opCount = 0;

    for (const item of usersToHeal) {
      batch.update(item.ref, item.updates);
      opCount++;
      if (opCount >= 400) {
        await batch.commit();
        batch = db.batch();
        opCount = 0;
      }
    }

    if (opCount > 0) {
      await batch.commit();
    }
    console.log(` ✓ Successfully healed ${usersToHeal.length} user records in Firestore.`);
  } else if (!isCommit) {
    console.log(` ℹ [DRY-RUN] ${usersToHeal.length} user records would be updated in commit mode.`);
  }

  /* -------------------------------------------------------------------------- */
  /* PHASE 2: SCAN & HEAL PURCHASES COLLECTION                                  */
  /* -------------------------------------------------------------------------- */
  console.log('\n[Phase 2] Scanning Firestore purchases collection...');
  const purchasesSnap = await db.collection('purchases').get();
  console.log(` • Total purchase documents discovered: ${purchasesSnap.size}`);

  const purchasesToHeal = [];

  for (const doc of purchasesSnap.docs) {
    const p = doc.data();
    const orderId = doc.id;

    let uid = p.userId || p.customer?.userId || '';
    if (!uid && orderId.startsWith('free_')) {
      const parts = orderId.split('_');
      if (parts.length >= 4) {
        const prefix = parts[2];
        for (const [k] of usersMap.entries()) {
          if (k.startsWith(prefix)) {
            uid = k;
            break;
          }
        }
      }
    }

    const cachedUser = uid ? usersMap.get(uid) : null;
    let authUser = null;
    if (uid && (!cachedUser?.name || !cachedUser?.email)) {
      try {
        if (auth && typeof auth.getUser === 'function') {
          authUser = await auth.getUser(uid);
        }
      } catch (aErr) {
        /* Continue gracefully */
      }
    }

    /* Extract customer details */
    const existingCustomer = p.customer || {};
    const candidateEmail =
      p.userEmail ||
      existingCustomer.email ||
      p.email ||
      cachedUser?.email ||
      authUser?.email ||
      '';

    const candidateContact =
      p.userPhone ||
      existingCustomer.contact ||
      existingCustomer.phone ||
      p.phone ||
      cachedUser?.phone ||
      cachedUser?.contact ||
      authUser?.phoneNumber ||
      '';

    const rawName =
      p.userName ||
      existingCustomer.name ||
      p.name ||
      cachedUser?.name ||
      cachedUser?.displayName ||
      authUser?.displayName ||
      '';

    let resolvedName = isValidName(rawName) ? rawName.trim() : '';
    if (!resolvedName && candidateEmail) {
      resolvedName = deriveNameFromEmail(candidateEmail);
    }
    if (!resolvedName && uid) {
      resolvedName = `User ${uid.slice(0, 8)}`;
    }
    if (!resolvedName) {
      resolvedName = 'Customer';
    }

    const resolvedEmail = String(candidateEmail || '').trim();
    const resolvedContact = String(candidateContact || '').trim();

    const enrichedCustomer = {
      name: resolvedName,
      email: resolvedEmail,
      contact: resolvedContact,
      phone: resolvedContact,
      userId: uid || existingCustomer.userId || ''
    };

    const updates = {};

    /* Ensure top-level userName */
    if (!p.userName || !isValidName(p.userName) || p.userName !== resolvedName) {
      updates.userName = resolvedName;
    }

    /* Ensure top-level userEmail */
    if (!p.userEmail || p.userEmail !== resolvedEmail) {
      if (resolvedEmail) updates.userEmail = resolvedEmail;
    }

    /* Ensure top-level userPhone */
    if (!p.userPhone || p.userPhone !== resolvedContact) {
      if (resolvedContact) updates.userPhone = resolvedContact;
    }

    /* Ensure enriched customer object */
    if (
      !p.customer ||
      !p.customer.name ||
      !isValidName(p.customer.name) ||
      p.customer.name !== resolvedName ||
      p.customer.email !== resolvedEmail ||
      (p.customer.contact !== resolvedContact && resolvedContact) ||
      p.customer.phone !== resolvedContact ||
      p.customer.userId !== enrichedCustomer.userId
    ) {
      updates.customer = enrichedCustomer;
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = new Date().toISOString();
      purchasesToHeal.push({
        id: orderId,
        uid,
        current: {
          userName: p.userName,
          userEmail: p.userEmail,
          customerName: p.customer?.name,
          customerEmail: p.customer?.email
        },
        updates,
        ref: doc.ref
      });
    }
  }

  console.log(` • Purchases requiring identity healing: ${purchasesToHeal.length}`);
  purchasesToHeal.forEach((item) => {
    console.log(`   - Purchase: ${item.id} (user: ${item.uid})`);
    console.log(`     Before • userName: '${item.current.userName}' | userEmail: '${item.current.userEmail}' | customer.name: '${item.current.customerName}'`);
    console.log(`     After  • userName: '${item.updates.userName}' | userEmail: '${item.updates.userEmail}' | customer.name: '${item.updates.customer?.name}'`);
  });

  if (isCommit && purchasesToHeal.length > 0) {
    console.log('\n[Phase 2 • Commit] Writing purchase updates to Firestore in batches...');
    let batch = db.batch();
    let opCount = 0;

    for (const item of purchasesToHeal) {
      batch.update(item.ref, item.updates);
      opCount++;
      if (opCount >= 400) {
        await batch.commit();
        batch = db.batch();
        opCount = 0;
      }
    }

    if (opCount > 0) {
      await batch.commit();
    }
    console.log(` ✓ Successfully healed ${purchasesToHeal.length} purchase records in Firestore.`);
  } else if (!isCommit) {
    console.log(` ℹ [DRY-RUN] ${purchasesToHeal.length} purchase records would be updated in commit mode.`);
  }

  /* -------------------------------------------------------------------------- */
  /* PHASE 3: VERIFY TARGET IDENTITIES                                          */
  /* -------------------------------------------------------------------------- */
  console.log('\n[Phase 3] Verifying specific target records...');

  const TARGET_USER_UID = 'FeK1xnhLowNJNP6oWI21sM236IK2';
  const TARGET_ORDER_ID = 'order_Ttx5YV63B2J8iQ';

  const targetUserSnap = await db.collection('users').doc(TARGET_USER_UID).get();
  const targetPurchaseSnap = await db.collection('purchases').doc(TARGET_ORDER_ID).get();

  console.log(`\n• Target User [${TARGET_USER_UID}]:`);
  if (targetUserSnap.exists) {
    const uData = targetUserSnap.data();
    console.log(`  name:        '${uData.name}'`);
    console.log(`  displayName: '${uData.displayName}'`);
    console.log(`  email:       '${uData.email}'`);
    console.log(`  phone:       '${uData.phone}'`);
    console.log(`  registeredEvents: ${JSON.stringify(uData.registeredEvents)}`);
  } else {
    console.log('  ❌ User document not found in Firestore.');
  }

  console.log(`\n• Target Purchase [${TARGET_ORDER_ID}]:`);
  if (targetPurchaseSnap.exists) {
    const pData = targetPurchaseSnap.data();
    console.log(`  userName:  '${pData.userName}'`);
    console.log(`  userEmail: '${pData.userEmail}'`);
    console.log(`  userPhone: '${pData.userPhone}'`);
    console.log(`  customer:  ${JSON.stringify(pData.customer)}`);
    console.log(`  status:    '${pData.status}'`);
  } else {
    console.log('  ❌ Purchase document not found in Firestore.');
  }

  console.log('\n================================================================================');
  console.log(' IDENTITY HEALING SUMMARY');
  console.log(` Mode:                     ${isCommit ? 'COMMIT' : 'DRY-RUN'}`);
  console.log(` Users Scanned:            ${usersSnap.size}`);
  console.log(` Users Healed / Flagged:   ${usersToHeal.length}`);
  console.log(` Purchases Scanned:        ${purchasesSnap.size}`);
  console.log(` Purchases Healed/Flagged: ${purchasesToHeal.length}`);
  console.log('================================================================================\n');
}

healMissingIdentities().catch((err) => {
  console.error('[healer] Fatal error during healing execution:', err);
  process.exit(1);
});
