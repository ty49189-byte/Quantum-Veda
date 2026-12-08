import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

async function runPurchaseAudit() {
  if (!db) {
    console.error('Database connection failed! db is null.');
    process.exit(1);
  }

  const [purchasesSnap, usersSnap, plansSnap, eventsSnap] = await Promise.all([
    db.collection('purchases').get(),
    db.collection('users').get(),
    db.collection('plans').get(),
    db.collection('events').get(),
  ]);

  const usersMap = new Map();
  usersSnap.docs.forEach(doc => {
    usersMap.set(doc.id, { id: doc.id, ...doc.data() });
  });

  const plansMap = new Map();
  plansSnap.docs.forEach(doc => {
    plansMap.set(doc.id, { id: doc.id, ...doc.data() });
  });

  const eventsMap = new Map();
  eventsSnap.docs.forEach(doc => {
    eventsMap.set(doc.id, { id: doc.id, ...doc.data() });
  });

  console.log(`Auditing ${purchasesSnap.size} purchase records against ${usersMap.size} users, ${plansMap.size} plans, and ${eventsMap.size} events.\n`);

  const auditReport = [];

  for (let i = 0; i < purchasesSnap.docs.length; i++) {
    const doc = purchasesSnap.docs[i];
    const data = doc.data();
    const docId = doc.id;

    const issues = [];
    const warnings = [];

    // 1. id / orderId
    const orderId = data.orderId || docId;
    if (!data.orderId) {
      warnings.push(`Missing 'orderId' field (defaulting to docId: ${docId})`);
    }

    // 2. userId
    const userId = data.userId || data.customer?.userId || '';
    let userMatched = null;
    let userIdPresent = Boolean(userId && userId.trim() !== '');

    if (!userIdPresent) {
      issues.push('Missing userId in root and customer object');
    } else {
      userMatched = usersMap.get(userId);
      if (!userMatched) {
        if (userId === 'user_test_failed_999') {
          warnings.push(`userId '${userId}' is a synthetic test account`);
        } else {
          issues.push(`userId '${userId}' does not match any document in users collection`);
        }
      }
    }

    // 3. Customer details
    const customer = data.customer || {};
    const name = customer.name || data.userName || data.name || (userMatched ? (userMatched.name || userMatched.displayName) : '') || '';
    const email = customer.email || data.userEmail || data.email || (userMatched ? userMatched.email : '') || '';
    const contact = customer.contact || data.userPhone || data.phone || (userMatched ? (userMatched.phone || userMatched.phoneNumber) : '') || '';

    if (!name || name.trim() === '') {
      warnings.push('Customer name is missing or blank');
    }
    if (!email || email.trim() === '') {
      issues.push('Customer email is missing or blank');
    } else if (!email.includes('@')) {
      issues.push(`Customer email format invalid: "${email}"`);
    }

    // Check if root customer object exists or is fragmented
    const hasStructuredCustomer = Boolean(data.customer && typeof data.customer === 'object');
    if (!hasStructuredCustomer) {
      warnings.push("Customer details not encapsulated in 'customer' object (legacy root format)");
    } else {
      if (!data.customer.name) warnings.push("customer.name is blank in stored document");
      if (!data.customer.email) warnings.push("customer.email is blank in stored document");
    }

    // 4. itemType
    const itemType = data.itemType || '';
    if (!['plan', 'event'].includes(itemType)) {
      issues.push(`itemType '${itemType}' is invalid or missing (expected 'plan' or 'event')`);
    }

    // 5. planId / eventId
    const planId = data.planId || data.rawPlanId || '';
    const eventId = data.eventId || '';

    if (itemType === 'plan') {
      if (!planId) {
        issues.push("itemType is 'plan' but planId is missing");
      } else {
        const canonicalPlan = planId === 'fellowship' ? 'builder_no_kit' : planId;
        if (!plansMap.has(canonicalPlan)) {
          warnings.push(`planId '${planId}' does not exist in plans collection`);
        }
      }
    } else if (itemType === 'event') {
      if (!eventId) {
        issues.push("itemType is 'event' but eventId is missing");
      } else {
        // check event match or aliases
        let eventFound = eventsMap.has(eventId);
        if (!eventFound) {
          for (const ev of eventsMap.values()) {
            if ((ev.aliases && ev.aliases.includes(eventId)) || (ev.aliasIds && ev.aliasIds.includes(eventId))) {
              eventFound = true;
              break;
            }
          }
        }
        if (!eventFound) {
          warnings.push(`eventId '${eventId}' does not exist in events collection or its aliases`);
        }
      }
    }

    // 6. Financials
    const financials = data.financials;
    let amountPaid = undefined;
    let currency = undefined;

    if (!financials || typeof financials !== 'object') {
      warnings.push("Missing 'financials' nested object (checking root amount/currency)");
      amountPaid = data.amount;
      currency = data.currency;
    } else {
      amountPaid = financials.amountPaid;
      currency = financials.currency;
    }

    if (amountPaid === undefined || amountPaid === null || Number.isNaN(amountPaid)) {
      issues.push(`amountPaid is invalid: ${amountPaid}`);
    } else if (typeof amountPaid !== 'number') {
      issues.push(`amountPaid is not a number: ${typeof amountPaid} (${amountPaid})`);
    }

    if (!currency || typeof currency !== 'string') {
      issues.push(`currency is invalid: ${currency}`);
    }

    // 7. Status
    const status = data.status;
    const validStatuses = ['completed', 'free', 'refunded', 'failed', 'paid'];
    if (!status || !validStatuses.includes(status.toLowerCase())) {
      issues.push(`status '${status}' is not one of expected [completed, free, refunded, failed]`);
    }

    // 8. purchasedAt (valid timestamp)
    const purchasedAt = data.purchasedAt || data.createdAt;
    let validTimestamp = false;
    if (!purchasedAt) {
      issues.push("Missing 'purchasedAt' or 'createdAt' timestamp");
    } else {
      const parsed = new Date(purchasedAt);
      if (isNaN(parsed.getTime())) {
        issues.push(`purchasedAt string '${purchasedAt}' is not a valid date`);
      } else {
        validTimestamp = true;
      }
    }

    // Admin viewability test (what admin-purchases.js produces for this record)
    const adminViewRecord = {
      id: docId,
      orderId,
      userId,
      userFound: Boolean(userMatched || userId === 'user_test_failed_999'),
      customer: {
        name,
        email,
        contact
      },
      itemType,
      planId: planId || null,
      eventId: eventId || null,
      itemName: data.itemName || (planId ? `Mission Vikram: ${planId}` : (eventId ? 'Event Registration' : 'Quantum Veda Access')),
      financials: {
        amountPaid: Number(amountPaid) || 0,
        currency: currency || 'INR',
      },
      status: status || 'completed',
      purchasedAt: purchasedAt || '',
    };

    auditReport.push({
      docId,
      record: adminViewRecord,
      rawKeys: Object.keys(data),
      issues,
      warnings,
      hasDiscrepancies: issues.length > 0,
    });
  }

  console.log('------------------------------------------------------------------------');
  console.log('SUMMARY OF PURCHASES AUDIT:');
  console.log('------------------------------------------------------------------------');
  const totalPurchases = auditReport.length;
  const criticalIssueCount = auditReport.filter(r => r.issues.length > 0).length;
  const warningCount = auditReport.filter(r => r.warnings.length > 0).length;
  const perfectCount = auditReport.filter(r => r.issues.length === 0 && r.warnings.length === 0).length;

  console.log(`Total Records: ${totalPurchases}`);
  console.log(`Records with Critical Issues: ${criticalIssueCount}`);
  console.log(`Records with Minor Warnings: ${warningCount}`);
  console.log(`Completely Clean Records: ${perfectCount}\n`);

  auditReport.forEach((r, idx) => {
    console.log(`[#${idx + 1}] Doc: ${r.docId} | Order: ${r.record.orderId}`);
    console.log(`     User: ${r.record.userId} (${r.record.userFound ? 'User Found' : 'User Missing'}) | ${r.record.customer.name} <${r.record.customer.email}> | Phone: ${r.record.customer.contact || 'N/A'}`);
    console.log(`     Item: [${r.record.itemType}] ${r.record.itemName} (Plan: ${r.record.planId || 'N/A'}, Event: ${r.record.eventId || 'N/A'})`);
    console.log(`     Financials: ${r.record.financials.currency} ${r.record.financials.amountPaid} | Status: ${r.record.status} | Date: ${r.record.purchasedAt}`);
    if (r.issues.length > 0) {
      console.log(`     ❌ CRITICAL ISSUES:`);
      r.issues.forEach(iss => console.log(`        - ${iss}`));
    }
    if (r.warnings.length > 0) {
      console.log(`     ⚠️ WARNINGS:`);
      r.warnings.forEach(warn => console.log(`        - ${warn}`));
    }
    console.log('');
  });

  return auditReport;
}

runPurchaseAudit().catch(err => {
  console.error('Audit failed:', err);
  process.exit(1);
});
