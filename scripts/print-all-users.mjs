import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'audit_dump.json'), 'utf8'));

console.log('Total users count:', data.users.length);

data.users.forEach((u, i) => {
  console.log(`[User ${i + 1}]`);
  console.log(`  UID: ${u._docId}`);
  console.log(`  Email: ${u.email}`);
  console.log(`  Name: ${u.name}`);
  console.log(`  purchasedPlans: ${JSON.stringify(u.purchasedPlans || [])}`);
  console.log(`  registeredEvents: ${JSON.stringify(u.registeredEvents || [])}`);
  console.log(`  createdAt: ${u.createdAt || null}`);
  console.log(`  lastLoginAt: ${u.lastLoginAt || null}`);
  console.log(`  updatedAt: ${u.updatedAt || null}`);
  console.log(`  phone: ${u.phone || null}`);
  console.log(`  role: ${u.role || null}`);
  console.log(`  isSeedAccount: ${u.isSeedAccount || false}`);
  console.log('');
});
