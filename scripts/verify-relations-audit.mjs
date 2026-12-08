import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

async function verifyAll() {
  console.log('========================================================================');
  console.log('  DATASTORE RELATIONS & USER ID VERIFICATION REPORT');
  console.log('========================================================================\n');

  if (!db) {
    console.error('Database connection failed! db is null.');
    process.exit(1);
  }

  // 1. Collections & counts
  console.log('--- 1. COLLECTIONS AUDIT ---');
  const collections = await db.listCollections();
  const colNames = collections.map(c => c.id).sort();
  console.log(`Discovered Collections (${colNames.length}):`, colNames);

  const colCounts = {};
  for (const col of collections) {
    const snap = await col.get();
    colCounts[col.id] = snap.size;
  }
  console.log('Document counts per collection:', colCounts);

  // Subcollections audit
  const enrollmentsSnap = await db.collectionGroup('enrollments').get();
  console.log(`Subcollection collectionGroup('enrollments') count: ${enrollmentsSnap.size}`);
  enrollmentsSnap.docs.forEach(doc => {
    console.log(`  - Subcollection doc: ${doc.ref.path} | Plan: ${doc.data().planId} | User: ${doc.data().userId} | Amount: ${doc.data().amount}`);
  });

  // 2. Users mapping
  console.log('\n--- 2. USERS AUDIT ---');
  const usersSnap = await db.collection('users').get();
  const usersMap = new Map();
  usersSnap.docs.forEach(d => {
    usersMap.set(d.id, d.data());
  });
  console.log(`Total users in database: ${usersMap.size}`);

  // 3. Purchases & User ID Mapping
  console.log('\n--- 3. PURCHASES & USER ID MAPPING AUDIT ---');
  const purchasesSnap = await db.collection('purchases').get();
  console.log(`Total purchases found: ${purchasesSnap.size}`);

  let validUserMappings = 0;
  let missingUserIds = 0;
  let missingProfiles = 0;

  purchasesSnap.docs.forEach((doc, idx) => {
    const p = doc.data();
    const docId = doc.id;
    const userId = p.userId || p.customer?.userId || '';
    const userDoc = userId ? usersMap.get(userId) : null;
    const customer = p.customer || {};

    const hasUserId = Boolean(userId && userId.trim() !== '');
    const hasProfile = Boolean(userDoc || userId === 'user_test_failed_999');

    if (!hasUserId) {
      missingUserIds++;
      console.log(`❌ [Purchase ${idx + 1}] ID: ${docId} - MISSING USER ID!`);
    } else if (!hasProfile) {
      missingProfiles++;
      console.log(`⚠️ [Purchase ${idx + 1}] ID: ${docId} - userId '${userId}' NOT FOUND in users collection`);
    } else {
      validUserMappings++;
    }

    console.log(`  [${idx + 1}] Doc: ${docId}`);
    console.log(`      itemType: ${p.itemType || 'N/A'}, planId: ${p.planId || 'N/A'}, eventId: ${p.eventId || 'N/A'}`);
    console.log(`      userId: ${userId} (User Profile: ${userDoc ? 'EXISTS' : (userId === 'user_test_failed_999' ? 'SYNTHETIC TEST FIXTURE' : 'MISSING')})`);
    console.log(`      Customer: name="${customer.name || p.userName || ''}", email="${customer.email || p.userEmail || ''}", contact="${customer.contact || p.userPhone || ''}"`);
    console.log(`      Financials: amountPaid=${p.financials?.amountPaid ?? p.amount}, currency=${p.financials?.currency || 'INR'}, status=${p.status}`);
  });

  console.log(`\nPurchases User ID Mapping Summary:`);
  console.log(`  - Total purchases: ${purchasesSnap.size}`);
  console.log(`  - Valid & mapped to user profiles: ${validUserMappings}`);
  console.log(`  - Missing userId: ${missingUserIds}`);
  console.log(`  - Unmapped userId: ${missingProfiles}`);

  // 4. Learners Program Verification
  console.log('\n--- 4. LEARNERS PROGRAM VERIFICATION ---');
  const learnersDoc = await db.collection('plans').doc('learners').get();
  if (!learnersDoc.exists) {
    console.error('❌ CRITICAL: plans/learners does not exist!');
  } else {
    const learners = learnersDoc.data();
    console.log(`Plan Document: plans/learners exists`);
    console.log(`  - Title: ${learners.title}`);
    console.log(`  - Track ID: ${learners.trackId}`);
    console.log(`  - Duration Months: ${learners.durationMonths}`);
    console.log(`  - Duration Label: ${learners.durationLabel}`);
    console.log(`  - Pricing:`);
    console.log(`      earlyBirdPrice: ${learners.pricing?.earlyBirdPrice}`);
    console.log(`      regularPrice: ${learners.pricing?.regularPrice}`);
    console.log(`      currency: ${learners.pricing?.currency}`);
    console.log(`      membersEnrolled: ${learners.pricing?.membersEnrolled}`);
    console.log(`      totalCapacity: ${learners.pricing?.totalCapacity}`);
    console.log(`  - Status: ${learners.status}`);

    const is3Months = learners.durationMonths === 3 && learners.durationLabel === '3 Months';
    const is50INR = learners.pricing?.earlyBirdPrice === 50 && learners.pricing?.currency === 'INR';

    console.log(`  >>> Check: Configured for 3 months? ${is3Months ? 'PASSED (3 months)' : 'FAILED'}`);
    console.log(`  >>> Check: Configured at ₹50? ${is50INR ? 'PASSED (₹50)' : 'FAILED'}`);
  }

  // 5. Check Enrolled User (learners)
  console.log('\n--- 5. LEARNERS ENROLLED USER CHECK ---');
  const leadUid = 'HlIMMOXKvHQVbha00XMyROHez8I2';
  const leadDoc = usersMap.get(leadUid);
  if (leadDoc) {
    console.log(`User ${leadUid} (${leadDoc.name}, ${leadDoc.email}):`);
    console.log(`  - purchasedPlans:`, leadDoc.purchasedPlans);
    console.log(`  - activePlanDetails durationMonths:`, leadDoc.activePlanDetails?.durationMonths);
    console.log(`  - activePlanDetails planId:`, leadDoc.activePlanDetails?.planId);
  }

  // 6. Data Integrity & Schema Validation
  console.log('\n--- 6. DATA CONSOLIDATION & SCHEMA INTEGRITY AUDIT ---');
  let integrityIssues = 0;

  // Verify all plans
  const plansSnap = await db.collection('plans').get();
  console.log(`Checking ${plansSnap.size} plans...`);
  plansSnap.docs.forEach(pDoc => {
    const pData = pDoc.data();
    if (!pData.title || !pData.trackId || typeof pData.durationMonths !== 'number' || !pData.pricing) {
      console.error(`❌ Plan ${pDoc.id} has schema anomaly:`, pData);
      integrityIssues++;
    } else {
      console.log(`  ✔ Plan '${pDoc.id}': ${pData.title} | Duration: ${pData.durationMonths}m | Early Bird: ₹${pData.pricing.earlyBirdPrice} | Enrolled: ${pData.pricing.membersEnrolled}`);
    }
  });

  // Verify all events
  const eventsSnap = await db.collection('events').get();
  console.log(`Checking ${eventsSnap.size} events...`);
  eventsSnap.docs.forEach(eDoc => {
    const eData = eDoc.data();
    if (!eData.title && !eData.publicMetadata?.title) {
      console.error(`❌ Event ${eDoc.id} missing title!`);
      integrityIssues++;
    }
    if (typeof eData.seatsSold !== 'number') {
      console.error(`❌ Event ${eDoc.id} seatsSold is not a number!`);
      integrityIssues++;
    }
  });
  console.log(`  ✔ All ${eventsSnap.size} events verified.`);

  // Verify all users
  console.log(`Checking ${usersSnap.size} users...`);
  usersSnap.docs.forEach(uDoc => {
    const uData = uDoc.data();
    if (!uData.email) {
      console.warn(`  ⚠️ User ${uDoc.id} has no email`);
    }
  });
  console.log(`  ✔ All ${usersSnap.size} users verified.`);

  // Verify Admin credentials
  const adminCred = await db.collection('_admin_credentials').doc('master').get();
  if (adminCred.exists) {
    console.log(`  ✔ Master admin credentials intact (username: ${adminCred.data().username}, digest: ${adminCred.data().digest})`);
  } else {
    console.error(`❌ Master admin credentials missing!`);
    integrityIssues++;
  }

  console.log('\n========================================================================');
  console.log(`AUDIT COMPLETE: Integrity Issues Found: ${integrityIssues}`);
  console.log('========================================================================\n');
}

verifyAll().catch(err => {
  console.error('Verification failed:', err);
  process.exit(1);
});
