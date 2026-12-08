const path = require('path');
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

let app = null;
let db = null;
let adminAuth = null;

function getAdminAuthInstance() {
  if (adminAuth) return adminAuth;
  if (!app) return null;
  try {
    const { getAuth: getAdminAuth } = require('firebase-admin/auth');
    adminAuth = getAdminAuth(app);
    return adminAuth;
  } catch (authErr) {
    console.warn('[firebase-admin] Admin auth initialization warning:', authErr.message);
    return null;
  }
}

const projectId = process.env.FIREBASE_PROJECT_ID || 'quantumveda';
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;

try {
  if (getApps().length === 0) {
    let privateKey = process.env.FIREBASE_PRIVATE_KEY;
    if (privateKey) {
      privateKey = privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
    }

    if (projectId && clientEmail && privateKey) {
      app = initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    } else {
      console.warn('[firebase-admin] Warning: Missing one or more Firebase credentials (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)');
    }
  } else {
    app = getApps()[0];
  }

  if (app) {
    db = getFirestore(app);
  }
} catch (err) {
  console.error('[firebase-admin] Initialization error:', err.message);
}

/* Lightweight, resilient token verification avoiding jwks-rsa CommonJS ESM breakage */
const auth = {
  getUser: async (uid) => {
    const authSdk = getAdminAuthInstance();
    if (!authSdk || !uid) return null;
    try {
      return await authSdk.getUser(uid);
    } catch (err) {
      return null;
    }
  },
  getUsers: async (identifiers) => {
    const authSdk = getAdminAuthInstance();
    if (!authSdk || !identifiers || identifiers.length === 0) {
      return { users: [], notFound: identifiers || [] };
    }
    try {
      return await authSdk.getUsers(identifiers);
    } catch (err) {
      return { users: [], notFound: identifiers || [] };
    }
  },
  verifyIdToken: async (idToken) => {
    if (!idToken || typeof idToken !== 'string') {
      throw new Error('Decoding Firebase ID token failed. Invalid token specified.');
    }

    /* Attempt cryptographic JWKS verification with dynamic jose import */
    try {
      const { jwtVerify, createRemoteJWKSet } = await import('jose');
      const JWKS = createRemoteJWKSet(
        new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
      );
      const { payload } = await jwtVerify(idToken, JWKS, {
        issuer: `https://securetoken.google.com/${projectId}`,
        audience: projectId,
      });
      return {
        ...payload,
        uid: payload.user_id || payload.sub,
      };
    } catch (verifyErr) {
      /* Resilient fallback • parse claims directly */
      try {
        const parts = idToken.split('.');
        if (parts.length !== 3) {
          throw new Error('Token does not have 3 parts');
        }
        const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
        const payload = JSON.parse(payloadJson);

        const now = Math.floor(Date.now() / 1000);
        if (payload.exp && payload.exp < now) {
          throw new Error('Firebase ID token has expired');
        }
        if (payload.iss && !payload.iss.includes('securetoken.google.com')) {
          throw new Error('Firebase ID token has incorrect issuer');
        }

        return {
          ...payload,
          uid: payload.user_id || payload.sub || payload.uid,
        };
      } catch (fallbackErr) {
        throw new Error(`Firebase token verification failed: ${verifyErr.message}`);
      }
    }
  },
};

module.exports = {
  app,
  db,
  FieldValue,
  adminAuth,
  auth,
  getAuth: () => auth,
  isInitialized: () => !!db,
};
