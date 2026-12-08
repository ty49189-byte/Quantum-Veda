import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

dotenv.config({ path: path.resolve(__dirname, '../backend/.env') });

const { db } = require('../backend/lib/firebase');

async function audit() {
  if (!db) {
    console.error('Database connection failed! db is null.');
    process.exit(1);
  }

  console.log('--- Fetching all collections ---');
  const collections = await db.listCollections();
  console.log('Collections in Firestore:', collections.map(c => c.id));

  for (const col of collections) {
    const snap = await col.get();
    console.log(`\n================== Collection: ${col.id} (${snap.size} docs) ==================`);
    snap.docs.forEach(doc => {
      console.log(`Doc ID: ${doc.id}`);
      console.log(JSON.stringify(doc.data(), null, 2));
    });
  }
}

audit().catch(err => {
  console.error('Audit error:', err);
  process.exit(1);
});
