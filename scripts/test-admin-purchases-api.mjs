import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const adminPurchasesHandler = require('../backend/api/admin-purchases');

async function testAdminPurchasesEndpoint() {
  const req = {
    method: 'GET',
    headers: {
      'x-admin-key': process.env.ADMIN_KEY || 'eventupdate@quantumveda'
    },
    query: {}
  };

  let responseData = null;
  let statusCode = null;

  const res = {
    setHeader: () => {},
    status: (code) => {
      statusCode = code;
      return {
        json: (data) => {
          responseData = data;
          return data;
        },
        end: () => {}
      };
    }
  };

  await adminPurchasesHandler(req, res);

  console.log(`HTTP Status: ${statusCode}`);
  console.log(`Total purchases returned: ${responseData.total}`);

  let missingCount = 0;
  responseData.purchases.forEach((p, idx) => {
    console.log(`\n--- Record #${idx + 1}: ${p.orderId} ---`);
    console.log(`  id: ${p.id}`);
    console.log(`  orderId: ${p.orderId}`);
    console.log(`  paymentId: ${p.paymentId}`);
    console.log(`  userId: ${p.userId}`);
    console.log(`  userName: ${p.userName}`);
    console.log(`  userEmail: ${p.userEmail}`);
    console.log(`  userPhone: ${p.userPhone}`);
    console.log(`  customer.name: ${p.customer?.name}`);
    console.log(`  customer.email: ${p.customer?.email}`);
    console.log(`  customer.contact: ${p.customer?.contact}`);
    console.log(`  itemName: ${p.itemName}`);
    console.log(`  itemType: ${p.itemType}`);
    console.log(`  planId: ${p.planId}`);
    console.log(`  eventId: ${p.eventId}`);
    console.log(`  financials.amountPaid: ${p.financials?.amountPaid}`);
    console.log(`  financials.currency: ${p.financials?.currency}`);
    console.log(`  status: ${p.status}`);
    console.log(`  purchasedAt: ${p.purchasedAt}`);

    const blanks = [];
    if (!p.id) blanks.push('id');
    if (!p.orderId) blanks.push('orderId');
    if (!p.userId) blanks.push('userId');
    if (!p.customer?.name) blanks.push('customer.name');
    if (!p.customer?.email) blanks.push('customer.email');
    if (!p.customer?.contact) blanks.push('customer.contact (phone)');
    if (!p.itemName) blanks.push('itemName');
    if (!p.itemType) blanks.push('itemType');
    if (p.financials?.amountPaid === undefined || p.financials?.amountPaid === null || isNaN(p.financials?.amountPaid)) blanks.push('amountPaid');
    if (!p.financials?.currency) blanks.push('currency');
    if (!p.status) blanks.push('status');
    if (!p.purchasedAt) blanks.push('purchasedAt');

    if (blanks.length > 0) {
      missingCount++;
      console.log(`  ⚠️ Blank / Missing attributes: ${blanks.join(', ')}`);
    } else {
      console.log(`  ✔ All core fields present and populated.`);
    }
  });

  console.log(`\nSummary: ${responseData.purchases.length - missingCount} fully populated records, ${missingCount} records with some missing optional/contact fields.`);
}

testAdminPurchasesEndpoint().catch(console.error);
