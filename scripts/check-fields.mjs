import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'audit_dump.json'), 'utf8'));

data.users.forEach((u, i) => {
  console.log(`User ${i+1}: ${u._docId}`);
  console.log(`  Name: ${u.name}`);
  console.log(`  Email: ${u.email}`);
  console.log(`  purchasedPlans: ${JSON.stringify(u.purchasedPlans)}`);
  console.log(`  registeredEvents: ${JSON.stringify(u.registeredEvents)}`);
  console.log(`  createdAt: ${u.createdAt}`);
  console.log(`  lastLoginAt: ${u.lastLoginAt}`);
  console.log(`  phone: ${u.phone}`);
  console.log(`  role: ${u.role}`);
  console.log(`  otherFields: ${Object.keys(u).filter(k => !['_docId','name','email','purchasedPlans','registeredEvents','createdAt','lastLoginAt','phone','role'].includes(k)).join(', ')}`);
  console.log('---');
});
