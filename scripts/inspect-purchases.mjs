import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'audit_dump.json'), 'utf8'));

console.log('=== DETAILED PURCHASES ===');
data.purchases.forEach((p, idx) => {
  console.log(`\n--- Purchase ${idx + 1}: ${p._docId} ---`);
  console.log(JSON.stringify(p, null, 2));
});
