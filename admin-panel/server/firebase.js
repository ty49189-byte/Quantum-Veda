import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import * as adminNamespace from 'firebase-admin';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load dotenv from potential locations, prioritizing backend/.env
const envCandidates = [
  path.resolve(__dirname, '../../backend/.env'),
  path.resolve(__dirname, '../backend/.env'),
  path.resolve(__dirname, '../.env'),
  path.resolve(process.cwd(), '../backend/.env'),
  path.resolve(process.cwd(), '.env'),
];

for (const envPath of envCandidates) {
  try {
    dotenv.config({ path: envPath });
  } catch {
    // continue
  }
}

const projectId = process.env.FIREBASE_PROJECT_ID || 'quantumveda';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
let privateKey = process.env.FIREBASE_PRIVATE_KEY;

if (privateKey) {
  privateKey = privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
}

let app = null;
let db = null;

try {
  const existingApps = getApps();
  if (existingApps.length === 0) {
    if (projectId && clientEmail && privateKey) {
      app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
      console.log(`[firebase-admin] Connected to Firebase project: ${projectId}`);
    } else {
      console.warn('[firebase-admin] Warning: Service account credentials missing or incomplete. Initializing default app.');
      app = initializeApp({ projectId });
    }
  } else {
    app = existingApps[0];
  }

  if (app) {
    db = getFirestore(app);
  }
} catch (err) {
  console.error('[firebase-admin] Error during initialization:', err.message);
}

// Composite admin object for backward and modular compatibility
const admin = {
  ...adminNamespace,
  app: () => app || getApp(),
  apps: getApps(),
  firestore: () => db || (app ? getFirestore(app) : null),
  auth: () => (app ? getAuth(app) : null),
  FieldValue,
  Timestamp,
  db,
};

export { db, admin, FieldValue, Timestamp };
export default admin;
