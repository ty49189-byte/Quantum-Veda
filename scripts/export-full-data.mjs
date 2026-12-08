import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

async function exportFullData() {
  const collections = ['users', 'plans', 'events', 'events_private', 'purchases', '_admin_credentials'];
  const fullData = {};

  for (const colName of collections) {
    const snap = await db.collection(colName).get();
    fullData[colName] = [];
    snap.forEach(doc => {
      fullData[colName].push({
        _docId: doc.id,
        ...doc.data()
      });
    });
  }

  const outPath = path.resolve(__dirname, 'audit_dump.json');
  fs.writeFileSync(outPath, JSON.stringify(fullData, null, 2));
  console.log(`Exported full data to ${outPath}`);
  console.log(`Counts:`, Object.fromEntries(Object.entries(fullData).map(([k, v]) => [k, v.length])));
}

exportFullData().catch(err => {
  console.error(err);
  process.exit(1);
});
