import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import { db } from './firebase.js';

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper functions
function parseDate(val) {
  if (!val) return null;
  if (typeof val.toDate === 'function') {
    return val.toDate();
  }
  if (typeof val === 'object' && ('_seconds' in val || 'seconds' in val)) {
    const s = val._seconds ?? val.seconds;
    return new Date(s * 1000);
  }
  if (typeof val === 'number') {
    return new Date(val);
  }
  const d = new Date(val);
  return isNaN(d.getTime()) ? null : d;
}

function enrichUser(docId, userData, now = new Date()) {
  const loginDate = parseDate(userData.lastLoginAt);
  const activityDate = loginDate || parseDate(userData.updatedAt) || parseDate(userData.createdAt);

  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();

  const isActive = Boolean(loginDate && (nowMs - loginDate.getTime() <= THIRTY_DAYS_MS));
  const isCurrent = Boolean(
    (loginDate && (nowMs - loginDate.getTime() <= SEVEN_DAYS_MS)) ||
    (activityDate && (nowMs - activityDate.getTime() <= SEVEN_DAYS_MS))
  );

  const purchasedPlans = Array.isArray(userData.purchasedPlans) ? userData.purchasedPlans : [];
  const hasPaidPlan = Boolean(
    purchasedPlans.length > 0 ||
    userData.plan ||
    userData.activePlanDetails?.planId
  );

  const planSet = new Set();
  purchasedPlans.forEach(p => { if (p) planSet.add(String(p)); });
  if (userData.plan) planSet.add(String(userData.plan));
  if (userData.activePlanDetails?.planId) planSet.add(String(userData.activePlanDetails.planId));
  const planList = Array.from(planSet);

  const registeredEvents = Array.isArray(userData.registeredEvents) ? userData.registeredEvents : [];

  return {
    id: docId,
    ...userData,
    isActive,
    isCurrent,
    hasPaidPlan,
    planList,
    registeredEvents,
  };
}

function normalizePlan(docId, data) {
  const pricing = data.pricing || {};
  const membersEnrolled = pricing.membersEnrolled ?? data.membersEnrolled ?? 0;
  const totalCapacity = pricing.totalCapacity ?? data.totalCapacity ?? 0;
  const duration = data.durationLabel || (data.durationMonths ? `${data.durationMonths} Months` : '') || data.duration || '';

  return {
    id: docId,
    ...data,
    title: data.title || '',
    status: data.status || 'active',
    duration,
    durationMonths: data.durationMonths,
    durationLabel: data.durationLabel,
    pricing,
    membersEnrolled,
    totalCapacity,
  };
}

function normalizePurchase(docId, data) {
  const financials = data.financials || {
    amountPaid: typeof data.amount === 'number' ? data.amount : 0,
    currency: data.currency || 'INR',
  };

  return {
    id: data.id || docId,
    orderId: data.orderId || docId,
    paymentId: data.paymentId || '',
    userId: data.userId || '',
    itemName: data.itemName || data.title || '',
    itemType: data.itemType || 'event',
    financials: {
      amountPaid: Number(financials.amountPaid) || 0,
      currency: financials.currency || 'INR',
    },
    status: data.status || 'completed',
    purchasedAt: data.purchasedAt || data.createdAt || '',
    ...data,
  };
}

function normalizeEvent(docId, data) {
  const pricing = data.pricing || {
    cost: typeof data.cost === 'number' ? data.cost : (Number(data.cost) || 0),
    currency: data.currency || 'INR',
    isFree: Boolean(data.isFree),
  };
  const seatsSold = pricing.seatsSold ?? data.seatsSold ?? 0;
  const capacity = pricing.capacity ?? pricing.totalCapacity ?? data.capacity ?? 0;
  const title = data.title || data.publicMetadata?.title || '';
  const date = data.date || data.publicMetadata?.date || '';
  const format = data.format || data.publicMetadata?.format || '';
  const speaker = data.speaker || data.publicMetadata?.speaker || '';

  return {
    id: docId,
    ...data,
    title,
    date,
    format,
    speaker,
    pricing,
    seatsSold,
    capacity,
  };
}

function convertToCSV(rows, columns) {
  if (!rows || rows.length === 0) return '';
  const headers = columns || Object.keys(rows[0]);

  const headerLine = headers.map(h => `"${String(h).replace(/"/g, '""')}"`).join(',');
  const rowLines = rows.map(row => {
    return headers.map(h => {
      let val = row[h];
      if (val === null || val === undefined) return '""';
      if (Array.isArray(val)) {
        val = val.join('; ');
      } else if (typeof val === 'object') {
        val = JSON.stringify(val);
      }
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(',');
  });

  return [headerLine, ...rowLines].join('\r\n');
}

// ---------------- API ROUTES ----------------

// Base health & info
app.get('/', (req, res) => {
  res.json({
    name: 'Quantum Veda Admin API',
    status: 'online',
    version: '1.0.0',
    endpoints: [
      '/api/admin-auth',
      '/api/metrics',
      '/api/users',
      '/api/plans',
      '/api/purchases',
      '/api/events',
      '/api/system/health',
      '/api/export/:type',
    ],
  });
});

app.get('/api', (req, res) => {
  res.json({ status: 'ok', message: 'Quantum Veda Admin API operational' });
});

// Admin Authentication Config & Helpers
const ADMIN_SECRET = process.env.ADMIN_KEY || 'eventupdate@quantumveda';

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

// Rate Limiter: Max 5 login attempts per minute per IP
const authAttemptsMap = new Map();

function isAuthRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60000;
  const maxAttempts = 5;
  const attempts = (authAttemptsMap.get(ip) || []).filter(t => now - t < windowMs);
  if (attempts.length >= maxAttempts) {
    return true;
  }
  attempts.push(now);
  authAttemptsMap.set(ip, attempts);
  return false;
}

// POST /api/admin-auth: Authenticate admin credentials with rate-limiting & timing-safe crypto
app.post(['/api/admin-auth', '/api/auth/admin'], async (req, res) => {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  if (isAuthRateLimited(ip)) {
    return res.status(429).json({ error: 'Too many authentication attempts. Please wait 1 minute.' });
  }

  const { username, password } = req.body || {};
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Invalid authentication request payload' });
  }

  try {
    let authConfig = FALLBACK_AUTH;
    if (db) {
      try {
        const snap = await db.collection('_admin_credentials').doc('master').get();
        if (snap.exists) {
          authConfig = snap.data();
        }
      } catch (dbErr) {
        console.warn('[admin-auth] Could not read _admin_credentials, using fallback:', dbErr.message);
      }
    }

    const isUserValid = safeCompare(username.trim(), authConfig.username);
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
});

// GET /api/metrics: Return aggregated counts
app.get(['/api/metrics', '/api/admin-metrics'], async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database service unavailable' });
    }

    const [usersSnap, purchasesSnap, plansSnap, eventsSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('purchases').get(),
      db.collection('plans').get(),
      db.collection('events').get(),
    ]);

    const now = new Date();
    const enrichedUsers = usersSnap.docs.map(doc => enrichUser(doc.id, doc.data(), now));

    const totalUsers = enrichedUsers.length;
    const activeUsers = enrichedUsers.filter(u => u.isActive).length;
    const currentUsers = enrichedUsers.filter(u => u.isCurrent).length;
    const paidPlanUsers = enrichedUsers.filter(u => u.hasPaidPlan).length;

    const allPurchases = purchasesSnap.docs.map(doc => normalizePurchase(doc.id, doc.data()));
    const totalPurchases = allPurchases.length;

    // Calculate total revenue for completed purchases
    const completedPurchases = allPurchases.filter(p => (p.status || '').toLowerCase() === 'completed');
    const totalRevenue = completedPurchases.reduce((acc, p) => {
      const amt = Number(p.financials?.amountPaid) || 0;
      return acc + amt;
    }, 0);

    const totalPlans = plansSnap.size;
    const totalEvents = eventsSnap.size;

    // Plan breakdown
    const planBreakdown = {};
    // Seed with known plans from plans collection
    plansSnap.docs.forEach(doc => {
      const data = doc.data();
      const planKey = data.id || doc.id;
      planBreakdown[planKey] = data.pricing?.membersEnrolled || 0;
    });

    // Also count enrolled users
    enrichedUsers.forEach(u => {
      u.planList.forEach(planId => {
        if (planBreakdown[planId] !== undefined) {
          // If we want exact user count rather than seed counter, or max of both
          // Let's count user docs
        }
      });
    });

    // Exact count of users enrolled in each plan based on user collection
    const userPlanCounts = {};
    enrichedUsers.forEach(u => {
      u.planList.forEach(planId => {
        userPlanCounts[planId] = (userPlanCounts[planId] || 0) + 1;
      });
    });

    // Merge: ensure all plans exist, prioritize actual user docs count if positive
    const combinedPlanBreakdown = { ...planBreakdown };
    Object.keys(userPlanCounts).forEach(planId => {
      combinedPlanBreakdown[planId] = Math.max(combinedPlanBreakdown[planId] || 0, userPlanCounts[planId]);
    });

    // Recent 5 purchases (sorted by purchasedAt descending)
    const sortedPurchases = [...allPurchases].sort((a, b) => {
      const timeA = parseDate(a.purchasedAt)?.getTime() || 0;
      const timeB = parseDate(b.purchasedAt)?.getTime() || 0;
      return timeB - timeA;
    });
    const recentPurchases = sortedPurchases.slice(0, 5).map(p => ({
      id: p.id,
      orderId: p.orderId,
      paymentId: p.paymentId,
      userId: p.userId,
      itemName: p.itemName,
      itemType: p.itemType,
      financials: p.financials,
      status: p.status,
      purchasedAt: p.purchasedAt,
    }));

    return res.status(200).json({
      totalUsers,
      activeUsers,
      currentUsers,
      paidPlanUsers,
      totalPurchases,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalPlans,
      totalEvents,
      planBreakdown: combinedPlanBreakdown,
      recentPurchases,
    });
  } catch (err) {
    console.error('[metrics] Error generating metrics:', err);
    return res.status(500).json({ error: 'Failed to retrieve metrics', message: err.message });
  }
});

// GET /api/users: Return array of enriched users with search and filter
app.get(['/api/users', '/api/admin-users'], async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database service unavailable' });
    }

    const { search, filter } = req.query;
    const usersSnap = await db.collection('users').get();
    const now = new Date();

    let users = usersSnap.docs.map(doc => enrichUser(doc.id, doc.data(), now));

    // Filter by type: all, active, current, paid, free
    if (filter) {
      const filterLower = String(filter).toLowerCase();
      if (filterLower === 'active') {
        users = users.filter(u => u.isActive);
      } else if (filterLower === 'current') {
        users = users.filter(u => u.isCurrent);
      } else if (filterLower === 'paid') {
        users = users.filter(u => u.hasPaidPlan);
      } else if (filterLower === 'free') {
        users = users.filter(u => !u.hasPaidPlan);
      }
    }

    // Search filter: name, email, phone, uid/id
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      users = users.filter(u => {
        const idMatch = (u.id || '').toLowerCase().includes(q);
        const nameMatch = (u.name || '').toLowerCase().includes(q);
        const emailMatch = (u.email || '').toLowerCase().includes(q);
        const phoneMatch = (u.phone || '').toLowerCase().includes(q);
        return idMatch || nameMatch || emailMatch || phoneMatch;
      });
    }

    return res.status(200).json({ users, count: users.length });
  } catch (err) {
    console.error('[users] Error fetching users:', err);
    return res.status(500).json({ error: 'Failed to retrieve users', message: err.message });
  }
});

// GET /api/plans: Return all plans from 'plans' collection
app.get(['/api/plans', '/api/admin-plans'], async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database service unavailable' });
    }

    const plansSnap = await db.collection('plans').get();
    const plans = plansSnap.docs.map(doc => normalizePlan(doc.id, doc.data()));

    return res.status(200).json({ plans, count: plans.length });
  } catch (err) {
    console.error('[plans] Error fetching plans:', err);
    return res.status(500).json({ error: 'Failed to retrieve plans', message: err.message });
  }
});

// GET /api/purchases: Return all purchases with filters
app.get(['/api/purchases', '/api/admin-purchases'], async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database service unavailable' });
    }

    const { search, status, itemType } = req.query;
    const purchasesSnap = await db.collection('purchases').get();

    let purchases = purchasesSnap.docs.map(doc => {
      const p = normalizePurchase(doc.id, doc.data());
      return {
        id: p.id,
        orderId: p.orderId,
        paymentId: p.paymentId,
        userId: p.userId,
        itemName: p.itemName,
        itemType: p.itemType,
        financials: p.financials,
        status: p.status,
        purchasedAt: p.purchasedAt,
        raw: p,
      };
    });

    // Filter by status
    if (status && typeof status === 'string' && status.trim()) {
      const statusLower = status.trim().toLowerCase();
      purchases = purchases.filter(p => (p.status || '').toLowerCase() === statusLower);
    }

    // Filter by itemType
    if (itemType && typeof itemType === 'string' && itemType.trim()) {
      const typeLower = itemType.trim().toLowerCase();
      purchases = purchases.filter(p => (p.itemType || '').toLowerCase() === typeLower);
    }

    // Search filter: orderId, paymentId, userId, itemName, id
    if (search && typeof search === 'string' && search.trim()) {
      const q = search.trim().toLowerCase();
      purchases = purchases.filter(p => {
        const idMatch = (p.id || '').toLowerCase().includes(q);
        const orderMatch = (p.orderId || '').toLowerCase().includes(q);
        const paymentMatch = (p.paymentId || '').toLowerCase().includes(q);
        const userMatch = (p.userId || '').toLowerCase().includes(q);
        const itemMatch = (p.itemName || '').toLowerCase().includes(q);
        return idMatch || orderMatch || paymentMatch || userMatch || itemMatch;
      });
    }

    // Sort by purchasedAt desc
    purchases.sort((a, b) => {
      const timeA = parseDate(a.purchasedAt)?.getTime() || 0;
      const timeB = parseDate(b.purchasedAt)?.getTime() || 0;
      return timeB - timeA;
    });

    return res.status(200).json({ purchases, count: purchases.length });
  } catch (err) {
    console.error('[purchases] Error fetching purchases:', err);
    return res.status(500).json({ error: 'Failed to retrieve purchases', message: err.message });
  }
});

// GET /api/events: Return all events from 'events' collection
app.get(['/api/events', '/api/admin-events'], async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database service unavailable' });
    }

    const eventsSnap = await db.collection('events').get();
    const events = eventsSnap.docs.map(doc => normalizeEvent(doc.id, doc.data()));

    return res.status(200).json({ events, count: events.length });
  } catch (err) {
    console.error('[events] Error fetching events:', err);
    return res.status(500).json({ error: 'Failed to retrieve events', message: err.message });
  }
});

// GET /api/system/health: Return database status, project info, collection counts
app.get(['/api/system/health', '/api/health'], async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({
        status: 'unhealthy',
        database: 'disconnected',
        projectId: process.env.FIREBASE_PROJECT_ID || 'quantumveda',
        error: 'Firestore database instance not initialized',
        timestamp: new Date().toISOString(),
      });
    }

    const [usersSnap, purchasesSnap, plansSnap, eventsSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('purchases').get(),
      db.collection('plans').get(),
      db.collection('events').get(),
    ]);

    return res.status(200).json({
      status: 'healthy',
      database: 'connected',
      projectId: process.env.FIREBASE_PROJECT_ID || 'quantumveda',
      collections: {
        users: usersSnap.size,
        purchases: purchasesSnap.size,
        plans: plansSnap.size,
        events: eventsSnap.size,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[health] Error during health check:', err);
    return res.status(500).json({
      status: 'error',
      database: 'error',
      projectId: process.env.FIREBASE_PROJECT_ID || 'quantumveda',
      error: err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

// GET /api/export/:type: Return CSV or JSON for 'users' or 'purchases'
app.get('/api/export/:type', async (req, res) => {
  try {
    if (!db) {
      return res.status(500).json({ error: 'Database service unavailable' });
    }

    const { type } = req.params;
    const format = (req.query.format || 'csv').toLowerCase();
    const timestamp = Date.now();

    if (type !== 'users' && type !== 'purchases') {
      return res.status(400).json({
        error: "Invalid export type. Supported types are 'users' or 'purchases'.",
      });
    }

    if (type === 'users') {
      const snap = await db.collection('users').get();
      const now = new Date();
      const users = snap.docs.map(doc => enrichUser(doc.id, doc.data(), now));

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="users_export_${timestamp}.json"`);
        return res.send(JSON.stringify(users, null, 2));
      }

      // Format as CSV
      const flatUsers = users.map(u => ({
        id: u.id,
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
        isActive: u.isActive,
        isCurrent: u.isCurrent,
        hasPaidPlan: u.hasPaidPlan,
        planList: u.planList.join('; '),
        registeredEvents: u.registeredEvents.join('; '),
        lastLoginAt: u.lastLoginAt || '',
        createdAt: u.createdAt || '',
      }));

      const columns = [
        'id',
        'name',
        'email',
        'phone',
        'isActive',
        'isCurrent',
        'hasPaidPlan',
        'planList',
        'registeredEvents',
        'lastLoginAt',
        'createdAt',
      ];

      const csvData = convertToCSV(flatUsers, columns);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="users_export_${timestamp}.csv"`);
      return res.send(csvData);
    }

    if (type === 'purchases') {
      const snap = await db.collection('purchases').get();
      const purchases = snap.docs.map(doc => normalizePurchase(doc.id, doc.data()));

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="purchases_export_${timestamp}.json"`);
        return res.send(JSON.stringify(purchases, null, 2));
      }

      const flatPurchases = purchases.map(p => ({
        id: p.id,
        orderId: p.orderId || '',
        paymentId: p.paymentId || '',
        userId: p.userId || '',
        itemName: p.itemName || '',
        itemType: p.itemType || '',
        amountPaid: p.financials?.amountPaid ?? 0,
        currency: p.financials?.currency || 'INR',
        status: p.status || '',
        purchasedAt: p.purchasedAt || '',
      }));

      const columns = [
        'id',
        'orderId',
        'paymentId',
        'userId',
        'itemName',
        'itemType',
        'amountPaid',
        'currency',
        'status',
        'purchasedAt',
      ];

      const csvData = convertToCSV(flatPurchases, columns);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="purchases_export_${timestamp}.csv"`);
      return res.send(csvData);
    }
  } catch (err) {
    console.error(`[export] Error exporting ${req.params?.type}:`, err);
    return res.status(500).json({ error: 'Export failed', message: err.message });
  }
});

// Start Express server
const server = app.listen(PORT, () => {
  console.log(`[admin-server] Quantum Veda Admin API running on port ${PORT}`);
});

export { app, server };
export default app;
