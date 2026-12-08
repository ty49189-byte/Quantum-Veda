const crypto = require('crypto');
const { db } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');

const ADMIN_SECRET = process.env.ADMIN_KEY || 'eventupdate@quantumveda';

// Fallback credentials in case database is temporarily unreachable
const FALLBACK_AUTH = {
  username: 'adm_76310744fcfe7685',
  salt: '043dca7de48449f967a1d8e8bfd31470',
  hash: 'ec3accd343fd8e5ff27486e8e5804d5eb1d1ccd5dec740e157504c097cfbd81250e159b23551244c0683be99de7cab36e20e1ec5ce3e246fde732f913087a593',
  iterations: 100000,
  digest: 'sha512',
};

function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  // Rate Limiting: 5 login attempts per minute per IP to prevent brute-forcing
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 5, keyPrefix: 'admin-auth' })) {
    return;
  }

  const { username, password } = req.body || {};

  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Invalid authentication request payload' });
  }

  try {
    let authDoc = null;
    if (db) {
      try {
        const snap = await db.collection('_admin_credentials').doc('master').get();
        if (snap.exists) {
          authDoc = snap.data();
        }
      } catch (dbErr) {
        console.warn('[admin-auth] Could not read _admin_credentials doc, using fallback:', dbErr.message);
      }
    }

    const authConfig = authDoc || FALLBACK_AUTH;

    // Verify username timing-safely
    const isUserValid = safeCompare(username.trim(), authConfig.username);

    // Compute PBKDF2 hash of candidate password
    const candidateHash = crypto
      .pbkdf2Sync(
        password.trim(),
        authConfig.salt,
        authConfig.iterations || 100000,
        64,
        authConfig.digest || 'sha512'
      )
      .toString('hex');

    const isPassValid = safeCompare(candidateHash, authConfig.hash);

    if (!isUserValid || !isPassValid) {
      return res.status(401).json({ error: 'Authentication failed: Invalid credentials' });
    }

    // Generate authenticated session token
    const timestamp = Date.now();
    const tokenSignature = crypto
      .createHmac('sha256', ADMIN_SECRET)
      .update(`${username}:${timestamp}:${authConfig.salt}`)
      .digest('hex');

    const sessionToken = Buffer.from(
      JSON.stringify({
        u: username,
        t: timestamp,
        sig: tokenSignature,
      })
    ).toString('base64url');

    return res.status(200).json({
      success: true,
      token: sessionToken,
      adminKey: ADMIN_SECRET,
      expiresIn: 86400,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[admin-auth] Internal error:', err);
    return res.status(500).json({ error: 'Internal authentication service error' });
  }
};
