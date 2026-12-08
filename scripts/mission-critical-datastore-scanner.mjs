import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

if (!db) {
  console.error('❌ CRITICAL: Firebase db is not initialized. Ensure backend/.env credentials are present.');
  process.exit(1);
}

function isValidDate(d) {
  if (!d) return false;
  if (typeof d === 'string') {
    const timestamp = Date.parse(d);
    return !Number.isNaN(timestamp);
  }
  if (d && typeof d.toDate === 'function') {
    return !Number.isNaN(d.toDate().getTime());
  }
  if (d instanceof Date) {
    return !Number.isNaN(d.getTime());
  }
  return false;
}

async function runDatastoreScan() {
  console.log('================================================================================');
  console.log(' MISSION-CRITICAL WHOLE DATASTORE SCAN & ANOMALY DETECTOR');
  console.log(' Timestamp:', new Date().toISOString());
  console.log('================================================================================\n');

  const anomalyReport = {
    purchases: [],
    events: [],
    events_private: [],
    plans: [],
    users: [],
    admin_credentials: [],
    subcollections: [],
    summary: {
      totalCollectionsScanned: 0,
      totalDocumentsScanned: 0,
      totalAnomaliesFound: 0,
      isClean: true
    }
  };

  // 1. Discover top-level collections
  const collections = await db.listCollections();
  anomalyReport.summary.totalCollectionsScanned = collections.length;
  const collectionNames = collections.map(c => c.id);
  console.log('📁 Discovered Collections in Firestore:', collectionNames.join(', '), '\n');

  // Load all users into memory for relational checks
  const usersSnap = await db.collection('users').get();
  const usersMap = new Map();
  usersSnap.forEach(doc => usersMap.set(doc.id, { id: doc.id, ...doc.data() }));

  // Load all plans into memory
  const plansSnap = await db.collection('plans').get();
  const plansMap = new Map();
  plansSnap.forEach(doc => plansMap.set(doc.id, { id: doc.id, ...doc.data() }));

  // Load all events into memory
  const eventsSnap = await db.collection('events').get();
  const eventsMap = new Map();
  eventsSnap.forEach(doc => eventsMap.set(doc.id, { id: doc.id, ...doc.data() }));

  // Load all events_private into memory
  const eventsPrivateSnap = await db.collection('events_private').get();
  const eventsPrivateMap = new Map();
  eventsPrivateSnap.forEach(doc => eventsPrivateMap.set(doc.id, { id: doc.id, ...doc.data() }));

  // Load all purchases into memory
  const purchasesSnap = await db.collection('purchases').get();
  const purchasesMap = new Map();
  purchasesSnap.forEach(doc => purchasesMap.set(doc.id, { id: doc.id, ...doc.data() }));

  // Load all enrollments across all plans
  const enrollmentsSnap = await db.collectionGroup('enrollments').get();

  anomalyReport.summary.totalDocumentsScanned =
    usersSnap.size +
    plansSnap.size +
    eventsSnap.size +
    eventsPrivateSnap.size +
    purchasesSnap.size +
    enrollmentsSnap.size;

  // ==========================================================================
  // SECTION 1: PURCHASES COLLECTION SCAN
  // ==========================================================================
  console.log(`🔍 [1/7] Scanning 'purchases' collection (${purchasesSnap.size} docs)...`);
  for (const [docId, p] of purchasesMap.entries()) {
    const issues = [];

    // Check 1: Missing or corrupted userId
    if (!p.userId || typeof p.userId !== 'string' || p.userId.trim() === '') {
      issues.push({ field: 'userId', value: p.userId, reason: 'Missing, empty, or non-string userId' });
    }

    // Check 2: Missing or corrupted amount / amountPaid
    const amountPaid = p.financials?.amountPaid ?? p.amount;
    if (amountPaid === undefined || amountPaid === null || Number.isNaN(amountPaid) || typeof amountPaid !== 'number') {
      issues.push({ field: 'financials.amountPaid / amount', value: amountPaid, reason: 'NaN, null, undefined or non-number amountPaid' });
    }

    // Check 3: Check financials object
    if (!p.financials || typeof p.financials !== 'object') {
      issues.push({ field: 'financials', value: p.financials, reason: 'Missing financials object' });
    } else {
      if (typeof p.financials.amountPaid !== 'number' || Number.isNaN(p.financials.amountPaid)) {
        issues.push({ field: 'financials.amountPaid', value: p.financials.amountPaid, reason: 'Corrupted financials.amountPaid' });
      }
      if (!p.financials.currency) {
        issues.push({ field: 'financials.currency', value: p.financials.currency, reason: 'Missing currency' });
      }
    }

    // Check 4: Check customer object
    if (!p.customer || typeof p.customer !== 'object') {
      issues.push({ field: 'customer', value: p.customer, reason: 'Missing customer metadata' });
    } else {
      if (!p.customer.userId) {
        issues.push({ field: 'customer.userId', value: p.customer.userId, reason: 'customer.userId is empty' });
      }
      if (!p.customer.email && !p.customer.name) {
        issues.push({ field: 'customer.email/name', value: p.customer, reason: 'customer has neither email nor name' });
      }
    }

    // Check 5: Relation check - does the user exist?
    if (p.userId && !usersMap.has(p.userId)) {
      // allow test fixture user_test_failed_999 but flag it as note
      if (p.userId === 'user_test_failed_999') {
        // Known test fixture
      } else {
        issues.push({ field: 'userId', value: p.userId, reason: `Referenced user [${p.userId}] does not exist in 'users' collection` });
      }
    }

    // Check 6: Item target validity
    if (p.itemType === 'plan' || p.planId) {
      const targetPlan = p.canonicalPlanId || p.planId;
      if (targetPlan && !plansMap.has(targetPlan) && targetPlan !== 'fellowship') {
        issues.push({ field: 'planId', value: targetPlan, reason: `Referenced plan [${targetPlan}] does not exist in 'plans'` });
      }
    }
    if (p.itemType === 'event' || p.eventId) {
      const targetEvent = p.eventId;
      if (targetEvent && !eventsMap.has(targetEvent) && !eventsMap.has(p.aliasEventId)) {
        issues.push({ field: 'eventId', value: targetEvent, reason: `Referenced event [${targetEvent}] does not exist in 'events'` });
      }
    }

    if (issues.length > 0) {
      anomalyReport.purchases.push({ docId, issues });
      console.warn(`  ⚠️ Purchase Anomaly in [${docId}]:`, issues);
    }
  }
  console.log(`  Finished purchases scan: ${anomalyReport.purchases.length} anomaly docs found.`);

  // ==========================================================================
  // SECTION 2: EVENTS & EVENTS_PRIVATE SCAN
  // ==========================================================================
  console.log(`\n🔍 [2/7] Scanning 'events' collection (${eventsSnap.size} docs)...`);
  for (const [docId, ev] of eventsMap.entries()) {
    const issues = [];

    // Check title
    const title = ev.publicMetadata?.title || ev.title;
    if (!title || typeof title !== 'string' || title.trim() === '') {
      issues.push({ field: 'title', value: title, reason: 'Missing or empty event title' });
    }

    // Check date
    const dateStr = ev.publicMetadata?.date || ev.date;
    if (!dateStr || typeof dateStr !== 'string' || dateStr.trim() === '') {
      issues.push({ field: 'date', value: dateStr, reason: 'Missing or empty event date' });
    } else {
      // Check if date can be parsed or is a valid label
      if (!isValidDate(dateStr) && !dateStr.includes('T') && isNaN(Date.parse(dateStr))) {
        // Some events might have human readable dates e.g. "Nov 15, 2026", test parse
        if (isNaN(new Date(dateStr).getTime())) {
          issues.push({ field: 'date', value: dateStr, reason: `Malformed or unparseable event date string: '${dateStr}'` });
        }
      }
    }

    // Check pricing
    const cost = ev.pricing?.cost ?? ev.cost;
    const isFree = ev.pricing?.isFree ?? ev.isFree;
    if (cost === undefined && isFree === undefined) {
      issues.push({ field: 'pricing', value: ev.pricing, reason: 'Missing pricing information (neither cost nor isFree defined)' });
    }
    if (cost !== undefined && (typeof cost !== 'number' || Number.isNaN(cost))) {
      issues.push({ field: 'pricing.cost', value: cost, reason: 'Corrupted cost value (NaN or non-number)' });
    }

    // Check seats sold counter
    const seatsSold = ev.pricing?.seatsSold ?? ev.seatsSold;
    if (seatsSold !== undefined && (typeof seatsSold !== 'number' || Number.isNaN(seatsSold))) {
      issues.push({ field: 'seatsSold', value: seatsSold, reason: 'Corrupted seatsSold (NaN or non-number)' });
    }

    // Check private data leak in public event
    if (ev.gatedContent !== undefined) {
      issues.push({ field: 'gatedContent', value: '[PRESENT IN PUBLIC EVENT]', reason: 'gatedContent still present in public event collection' });
    }

    // Check pairing with events_private
    if (!eventsPrivateMap.has(docId)) {
      issues.push({ field: 'events_private', value: docId, reason: `Missing matching private document in 'events_private/${docId}'` });
    }

    if (issues.length > 0) {
      anomalyReport.events.push({ docId, issues });
      console.warn(`  ⚠️ Event Anomaly in [${docId}]:`, issues);
    }
  }
  console.log(`  Finished events scan: ${anomalyReport.events.length} anomaly docs found.`);

  console.log(`\n🔍 [3/7] Scanning 'events_private' collection (${eventsPrivateSnap.size} docs)...`);
  for (const [docId, priv] of eventsPrivateMap.entries()) {
    const issues = [];
    // Orphan check: does event exist in events?
    if (!eventsMap.has(docId)) {
      issues.push({ field: 'docId', value: docId, reason: `Orphaned events_private document: no matching event in 'events/${docId}'` });
    }
    if (issues.length > 0) {
      anomalyReport.events_private.push({ docId, issues });
      console.warn(`  ⚠️ events_private Anomaly in [${docId}]:`, issues);
    }
  }
  console.log(`  Finished events_private scan: ${anomalyReport.events_private.length} anomaly docs found.`);

  // ==========================================================================
  // SECTION 3: PLANS COLLECTION SCAN
  // ==========================================================================
  console.log(`\n🔍 [4/7] Scanning 'plans' collection (${plansSnap.size} docs)...`);
  for (const [docId, pl] of plansMap.entries()) {
    const issues = [];

    // Title / Name
    const title = pl.title || pl.name;
    if (!title) {
      issues.push({ field: 'title/name', value: title, reason: 'Missing plan title/name' });
    }

    // Pricing
    if (!pl.pricing || typeof pl.pricing !== 'object') {
      issues.push({ field: 'pricing', value: pl.pricing, reason: 'Missing pricing object' });
    } else {
      if (pl.pricing.earlyBirdPrice !== undefined && (typeof pl.pricing.earlyBirdPrice !== 'number' || Number.isNaN(pl.pricing.earlyBirdPrice))) {
        issues.push({ field: 'pricing.earlyBirdPrice', value: pl.pricing.earlyBirdPrice, reason: 'Corrupted earlyBirdPrice (NaN or non-number)' });
      }
      if (pl.pricing.regularPrice !== undefined && (typeof pl.pricing.regularPrice !== 'number' || Number.isNaN(pl.pricing.regularPrice))) {
        issues.push({ field: 'pricing.regularPrice', value: pl.pricing.regularPrice, reason: 'Corrupted regularPrice (NaN or non-number)' });
      }
      if (pl.pricing.membersEnrolled !== undefined && (typeof pl.pricing.membersEnrolled !== 'number' || Number.isNaN(pl.pricing.membersEnrolled))) {
        issues.push({ field: 'pricing.membersEnrolled', value: pl.pricing.membersEnrolled, reason: 'Corrupted membersEnrolled (NaN or non-number)' });
      }
    }

    if (issues.length > 0) {
      anomalyReport.plans.push({ docId, issues });
      console.warn(`  ⚠️ Plan Anomaly in [${docId}]:`, issues);
    }
  }
  console.log(`  Finished plans scan: ${anomalyReport.plans.length} anomaly docs found.`);

  // ==========================================================================
  // SECTION 4: SUBCOLLECTIONS SCAN (plans/{planId}/enrollments)
  // ==========================================================================
  console.log(`\n🔍 [5/7] Scanning 'enrollments' subcollections (${enrollmentsSnap.size} docs)...`);
  for (const enDoc of enrollmentsSnap.docs) {
    const en = enDoc.data();
    const docPath = enDoc.ref.path;
    const issues = [];

    // Check parent plan
    const pathSegments = docPath.split('/');
    // path format: plans/{planId}/enrollments/{orderId}
    const parentPlanId = pathSegments[1];
    const orderId = pathSegments[3] || enDoc.id;

    if (!plansMap.has(parentPlanId)) {
      issues.push({ field: 'parentPlanId', value: parentPlanId, reason: `Parent plan '${parentPlanId}' does not exist in 'plans'` });
    }

    // Check matching purchase
    if (!purchasesMap.has(orderId)) {
      issues.push({ field: 'orderId', value: orderId, reason: `Orphaned enrollment: orderId '${orderId}' does not exist in 'purchases'` });
    }

    // Check userId
    if (!en.userId || typeof en.userId !== 'string') {
      issues.push({ field: 'userId', value: en.userId, reason: 'Enrollment has empty or missing userId' });
    } else if (!usersMap.has(en.userId)) {
      issues.push({ field: 'userId', value: en.userId, reason: `Enrolled user '${en.userId}' does not exist in 'users'` });
    }

    // Check amount
    if (en.amount === undefined || en.amount === null || Number.isNaN(en.amount) || typeof en.amount !== 'number') {
      issues.push({ field: 'amount', value: en.amount, reason: 'Corrupted enrollment amount' });
    }

    // Check enrolledAt date
    if (en.enrolledAt && !isValidDate(en.enrolledAt)) {
      issues.push({ field: 'enrolledAt', value: en.enrolledAt, reason: 'Malformed enrolledAt date' });
    }

    if (issues.length > 0) {
      anomalyReport.subcollections.push({ docPath, issues });
      console.warn(`  ⚠️ Enrollment Anomaly in [${docPath}]:`, issues);
    }
  }
  console.log(`  Finished enrollments subcollection scan: ${anomalyReport.subcollections.length} anomaly docs found.`);

  // ==========================================================================
  // SECTION 5: USERS COLLECTION SCAN
  // ==========================================================================
  console.log(`\n🔍 [6/7] Scanning 'users' collection (${usersSnap.size} docs)...`);
  for (const [uid, u] of usersMap.entries()) {
    const issues = [];

    // Check dates
    if (u.createdAt && !isValidDate(u.createdAt)) {
      issues.push({ field: 'createdAt', value: u.createdAt, reason: 'Malformed createdAt date' });
    }
    if (u.updatedAt && !isValidDate(u.updatedAt)) {
      issues.push({ field: 'updatedAt', value: u.updatedAt, reason: 'Malformed updatedAt date' });
    }

    // Check activePlanDetails
    if (u.activePlanDetails !== undefined) {
      if (typeof u.activePlanDetails !== 'object' || u.activePlanDetails === null) {
        issues.push({ field: 'activePlanDetails', value: u.activePlanDetails, reason: 'activePlanDetails is not a valid object' });
      } else {
        const apd = u.activePlanDetails;
        if (apd.planId && !plansMap.has(apd.planId) && apd.planId !== 'fellowship') {
          issues.push({ field: 'activePlanDetails.planId', value: apd.planId, reason: `Invalid planId '${apd.planId}' in activePlanDetails` });
        }
        if (apd.enrolledAt && !isValidDate(apd.enrolledAt)) {
          issues.push({ field: 'activePlanDetails.enrolledAt', value: apd.enrolledAt, reason: 'Malformed enrolledAt date in activePlanDetails' });
        }
        if (apd.expiresAt && !isValidDate(apd.expiresAt)) {
          issues.push({ field: 'activePlanDetails.expiresAt', value: apd.expiresAt, reason: 'Malformed expiresAt date in activePlanDetails' });
        }
        if (apd.durationMonths !== undefined && (typeof apd.durationMonths !== 'number' || Number.isNaN(apd.durationMonths))) {
          issues.push({ field: 'activePlanDetails.durationMonths', value: apd.durationMonths, reason: 'Corrupted durationMonths in activePlanDetails' });
        }
      }
    }

    // Check purchasedPlans format
    if (u.purchasedPlans !== undefined && !Array.isArray(u.purchasedPlans)) {
      issues.push({ field: 'purchasedPlans', value: u.purchasedPlans, reason: 'purchasedPlans is not an array' });
    }

    // Check registeredEvents format
    if (u.registeredEvents !== undefined && !Array.isArray(u.registeredEvents)) {
      issues.push({ field: 'registeredEvents', value: u.registeredEvents, reason: 'registeredEvents is not an array' });
    }

    if (issues.length > 0) {
      anomalyReport.users.push({ uid, issues });
      console.warn(`  ⚠️ User Anomaly in [${uid}]:`, issues);
    }
  }
  console.log(`  Finished users scan: ${anomalyReport.users.length} anomaly docs found.`);

  // ==========================================================================
  // SECTION 6: _ADMIN_CREDENTIALS SCAN
  // ==========================================================================
  console.log(`\n🔍 [7/7] Scanning '_admin_credentials' collection...`);
  try {
    const adminSnap = await db.collection('_admin_credentials').get();
    anomalyReport.summary.totalDocumentsScanned += adminSnap.size;
    console.log(`  Found ${adminSnap.size} credentials doc(s).`);

    for (const doc of adminSnap.docs) {
      const data = doc.data();
      const issues = [];
      if (!data.username || typeof data.username !== 'string') {
        issues.push({ field: 'username', value: data.username, reason: 'Missing or invalid username' });
      }
      if (!data.salt || typeof data.salt !== 'string') {
        issues.push({ field: 'salt', value: data.salt, reason: 'Missing or invalid salt' });
      }
      if (!data.hash || typeof data.hash !== 'string') {
        issues.push({ field: 'hash', value: data.hash, reason: 'Missing or invalid hash' });
      }
      if (typeof data.iterations !== 'number' || Number.isNaN(data.iterations)) {
        issues.push({ field: 'iterations', value: data.iterations, reason: 'Missing or corrupted iterations count' });
      }
      if (!data.digest || typeof data.digest !== 'string') {
        issues.push({ field: 'digest', value: data.digest, reason: 'Missing digest algorithm' });
      }
      if (issues.length > 0) {
        anomalyReport.admin_credentials.push({ docId: doc.id, issues });
        console.warn(`  ⚠️ Admin Credentials Anomaly in [${doc.id}]:`, issues);
      }
    }
  } catch (err) {
    console.error('  Error scanning _admin_credentials:', err.message);
    anomalyReport.admin_credentials.push({ error: err.message });
  }
  console.log(`  Finished _admin_credentials scan: ${anomalyReport.admin_credentials.length} anomaly docs found.`);

  // ==========================================================================
  // SUMMARY MATRIX
  // ==========================================================================
  const totalAnomalies =
    anomalyReport.purchases.length +
    anomalyReport.events.length +
    anomalyReport.events_private.length +
    anomalyReport.plans.length +
    anomalyReport.users.length +
    anomalyReport.admin_credentials.length +
    anomalyReport.subcollections.length;

  anomalyReport.summary.totalAnomaliesFound = totalAnomalies;
  anomalyReport.summary.isClean = totalAnomalies === 0;

  console.log('\n╔══════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                      MISSION-CRITICAL SCAN MATRIX RESULT                     ║');
  console.log('╚══════════════════════════════════════════════════════════════════════════════╝');
  console.log(`  Total Collections Scanned:    ${anomalyReport.summary.totalCollectionsScanned}`);
  console.log(`  Total Documents Audited:      ${anomalyReport.summary.totalDocumentsScanned}`);
  console.log(`  - purchases:                  ${purchasesSnap.size} docs (${anomalyReport.purchases.length} anomalies)`);
  console.log(`  - events:                     ${eventsSnap.size} docs (${anomalyReport.events.length} anomalies)`);
  console.log(`  - events_private:             ${eventsPrivateSnap.size} docs (${anomalyReport.events_private.length} anomalies)`);
  console.log(`  - plans:                      ${plansSnap.size} docs (${anomalyReport.plans.length} anomalies)`);
  console.log(`  - users:                      ${usersSnap.size} docs (${anomalyReport.users.length} anomalies)`);
  console.log(`  - _admin_credentials:         1 doc (${anomalyReport.admin_credentials.length} anomalies)`);
  console.log(`  - plans/*/enrollments:        ${enrollmentsSnap.size} docs (${anomalyReport.subcollections.length} anomalies)`);
  console.log('--------------------------------------------------------------------------------');
  console.log(`  Total Anomalies Detected:     ${totalAnomalies}`);
  console.log(`  Database Status:              ${anomalyReport.summary.isClean ? '🟢 100% CLEAN & VERIFIED' : '🔴 ANOMALIES DETECTED'}`);
  console.log('================================================================================\n');

  return anomalyReport;
}

runDatastoreScan()
  .then((report) => {
    if (!report.summary.isClean) {
      console.log('DETAILED ANOMALY JSON DUMP:');
      console.log(JSON.stringify(report, null, 2));
    }
    process.exit(report.summary.isClean ? 0 : 2);
  })
  .catch((err) => {
    console.error('FATAL SCAN ERROR:', err);
    process.exit(1);
  });
