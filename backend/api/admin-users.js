const crypto = require('crypto');
const { db, auth } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');
const { isValidName, deriveNameFromEmail } = require('../lib/identity');

const ADMIN_SECRET = process.env.ADMIN_KEY || 'eventupdate@quantumveda';

function safeCompare(candidate, secret) {
  if (typeof candidate !== 'string' || typeof secret !== 'string') return false;
  const hashCandidate = crypto.createHash('sha256').update(candidate.trim()).digest();
  const hashSecret = crypto.createHash('sha256').update(secret.trim()).digest();
  return crypto.timingSafeEqual(hashCandidate, hashSecret);
}

function canonicalPlanId(id) {
  if (!id || typeof id !== 'string') return '';
  const cleaned = id.toLowerCase().trim().replace(/[-_]program$/, '');
  if (cleaned === 'fellowship') return 'builder_no_kit';
  if (cleaned === 'builder' || cleaned === 'builder_digital' || cleaned === 'builder-digital' || cleaned === 'builderdigital') {
    return 'builder_no_kit';
  }
  if (cleaned === 'builder_kit' || cleaned === 'builder-kit' || cleaned === 'builderwithkit') {
    return 'builder_with_kit';
  }
  return cleaned;
}

function parseDateMs(val) {
  if (!val) return 0;
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  if (typeof val === 'object' && ('_seconds' in val || 'seconds' in val)) {
    return (val._seconds ?? val.seconds) * 1000;
  }
  if (typeof val === 'number') return val;
  const d = new Date(val);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // Rate Limiting: 60 requests per minute
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 60, keyPrefix: 'admin-users' })) {
    return;
  }

  // Admin authentication check
  const adminKey = req.headers['x-admin-key'];
  if (!adminKey || !safeCompare(adminKey, ADMIN_SECRET)) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or missing admin credentials' });
  }

  if (!db) {
    return res.status(500).json({ error: 'Database service unavailable' });
  }

  try {
    const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 50, 1), 100);
    const startAfter = req.query?.startAfter || req.query?.cursor;
    const offset = parseInt(req.query?.offset, 10) || 0;
    const { search, filter } = req.query || {};

    let totalCount = 0;
    try {
      const countSnap = await db.collection('users').count().get();
      totalCount = countSnap.data().count;
    } catch {
      totalCount = 0;
    }

    // Chunk Query: Reverse-chronological users, protecting read quota
    let query = db.collection('users').orderBy('createdAt', 'desc');

    if (startAfter) {
      try {
        const cursorDoc = await db.collection('users').doc(startAfter).get();
        if (cursorDoc.exists) {
          query = query.startAfter(cursorDoc);
        } else {
          query = query.startAfter(startAfter);
        }
      } catch {
        query = query.startAfter(startAfter);
      }
    } else if (offset > 0) {
      query = query.offset(offset);
    }

    query = query.limit(limit);
    const snap = await query.get();

    // Group purchases ONLY for users in this chunk to prevent full-collection scans
    const userPurchasesMap = new Map();
    const uids = snap.docs.map((d) => d.id).filter(Boolean);

    if (uids.length > 0) {
      for (let i = 0; i < uids.length; i += 30) {
        const batchUids = uids.slice(i, i + 30);
        try {
          const pSnap = await db.collection('purchases').where('userId', 'in', batchUids).get();
          pSnap.docs.forEach((pDoc) => {
            const p = pDoc.data();
            const uid = p.userId;
            if (!uid) return;
            if (!userPurchasesMap.has(uid)) userPurchasesMap.set(uid, []);
            userPurchasesMap.get(uid).push(p);
          });
        } catch (subErr) {
          console.warn('[admin-users] Purchase batch lookup error:', subErr.message);
        }
      }
    }

    // Enrich missing user profiles from Firebase Auth
    const authUsersMap = new Map();
    const uidsNeedingAuth = snap.docs
      .map((d) => {
        const data = d.data() || {};
        const name = data.name || data.displayName;
        const email = data.email;
        if (!isValidName(name) || !email) {
          return d.id;
        }
        return null;
      })
      .filter(Boolean);

    if (uidsNeedingAuth.length > 0 && auth && typeof auth.getUsers === 'function') {
      for (let i = 0; i < uidsNeedingAuth.length; i += 100) {
        const batch = uidsNeedingAuth.slice(i, i + 100);
        try {
          const authRes = await auth.getUsers(batch.map((uid) => ({ uid })));
          if (authRes && Array.isArray(authRes.users)) {
            authRes.users.forEach((u) => {
              authUsersMap.set(u.uid, u);
            });
          }
        } catch (authErr) {
          console.warn('[admin-users] Auth batch lookup note:', authErr.message);
        }
      }
    }

    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    let users = snap.docs.map((d) => {
      const data = d.data();
      const uid = d.id;
      const userPurchases = userPurchasesMap.get(uid) || [];

      // Calculate recent activity
      const lastLoginTime = parseDateMs(data.lastLoginAt);
      const updatedTime = parseDateMs(data.updatedAt);
      const createdTime = parseDateMs(data.createdAt);

      let latestPurchaseTime = 0;
      userPurchases.forEach((p) => {
        const pTime = parseDateMs(p.purchasedAt || p.createdAt || p.updatedAt);
        if (pTime > latestPurchaseTime) latestPurchaseTime = pTime;
      });

      const lastActiveTime = Math.max(lastLoginTime, updatedTime, createdTime, latestPurchaseTime);
      const isActive = lastActiveTime >= thirtyDaysAgo;
      const isCurrent = lastActiveTime >= sevenDaysAgo;

      // Normalize purchased plans (aliasing fellowship to builder_no_kit)
      const plansSet = new Set();
      if (Array.isArray(data.purchasedPlans)) {
        data.purchasedPlans.forEach((p) => {
          const c = canonicalPlanId(p);
          if (c) plansSet.add(c);
        });
      } else if (data.purchasedPlans && typeof data.purchasedPlans === 'string') {
        const c = canonicalPlanId(data.purchasedPlans);
        if (c) plansSet.add(c);
      }

      if (data.plan) {
        const c = canonicalPlanId(data.plan);
        if (c) plansSet.add(c);
      }
      if (data.activePlanDetails?.planId) {
        const c = canonicalPlanId(data.activePlanDetails.planId);
        if (c) plansSet.add(c);
      }

      // Cross-reference completed plan purchases
      userPurchases.forEach((p) => {
        const status = (p.status || 'completed').toLowerCase();
        if (status !== 'failed' && status !== 'refunded') {
          let rawPlanId = p.planId || p.raw?.planId || '';
          if (!rawPlanId && (p.itemType === 'plan' || (!p.eventId && !p.raw?.eventId))) {
            const itemLower = (p.itemName || '').toLowerCase();
            if (itemLower.includes('innovator')) rawPlanId = 'innovators';
            else if (itemLower.includes('learner')) rawPlanId = 'learners';
            else if (itemLower.includes('fellowship') || itemLower.includes('builder')) {
              rawPlanId = itemLower.includes('kit') && !itemLower.includes('no kit') ? 'builder_with_kit' : 'builder_no_kit';
            }
          }
          const c = canonicalPlanId(rawPlanId);
          if (c) plansSet.add(c);
        }
      });

      const purchasedPlans = Array.from(plansSet);
      const hasPaidPlan = purchasedPlans.length > 0 || Boolean(data.plan) || Boolean(data.activePlanDetails?.planId);

      // Normalize registered events
      const eventsSet = new Set();
      if (Array.isArray(data.registeredEvents)) {
        data.registeredEvents.forEach((e) => {
          if (e && typeof e === 'string') eventsSet.add(e.trim());
        });
      } else if (data.registeredEvents && typeof data.registeredEvents === 'string') {
        eventsSet.add(data.registeredEvents.trim());
      }

      // Cross-reference event purchases
      userPurchases.forEach((p) => {
        const status = (p.status || 'completed').toLowerCase();
        if (status !== 'failed' && status !== 'refunded') {
          const eid = p.eventId || p.raw?.eventId;
          if (eid && typeof eid === 'string') eventsSet.add(eid.trim());
        }
      });

      const registeredEvents = Array.from(eventsSet);

      const authUser = authUsersMap.get(uid);

      // Cross-reference user info from associated purchases if missing
      const purchaseWithName = userPurchases.find((p) => isValidName(p.userName || p.customer?.name || p.name));
      const purchaseWithEmail = userPurchases.find((p) => p.userEmail || p.customer?.email || p.email);
      const purchaseWithPhone = userPurchases.find((p) => p.userPhone || p.customer?.contact || p.customer?.phone || p.phone);

      const resolvedEmail =
        data.email ||
        authUser?.email ||
        purchaseWithEmail?.userEmail ||
        purchaseWithEmail?.customer?.email ||
        purchaseWithEmail?.email ||
        '';

      const validDocName = isValidName(data.name)
        ? data.name.trim()
        : (isValidName(data.displayName) ? data.displayName.trim() : '');

      const validAuthName = isValidName(authUser?.displayName) ? authUser.displayName.trim() : '';
      const validPurchaseName = purchaseWithName
        ? (purchaseWithName.userName || purchaseWithName.customer?.name || purchaseWithName.name).trim()
        : '';

      const fallbackName = resolvedEmail
        ? (resolvedEmail.split('@')[0] || deriveNameFromEmail(resolvedEmail))
        : `User ${d.id.slice(0, 8)}`;

      const name = validDocName || validAuthName || validPurchaseName || fallbackName || `User ${d.id.slice(0, 8)}`;

      const phone =
        data.phone ||
        data.contact ||
        authUser?.phoneNumber ||
        purchaseWithPhone?.userPhone ||
        purchaseWithPhone?.customer?.contact ||
        purchaseWithPhone?.customer?.phone ||
        purchaseWithPhone?.phone ||
        '';

      const photoURL = data.photoURL || authUser?.photoURL || '';

      return {
        id: d.id,
        uid: d.id,
        userId: d.id,
        name,
        email: resolvedEmail,
        phone,
        photoURL,
        createdAt: data.createdAt || data.updatedAt || '',
        lastLoginAt: data.lastLoginAt || '',
        updatedAt: data.updatedAt || '',
        isActive,
        isCurrent,
        hasPaidPlan,
        purchasedPlans,
        registeredEvents,
        raw: data,
      };
    });

    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      users = users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          u.uid.toLowerCase().includes(q) ||
          u.purchasedPlans.some((p) => p.toLowerCase().includes(q))
      );
    }

    if (filter === 'active') {
      users = users.filter((u) => u.isActive);
    } else if (filter === 'current') {
      users = users.filter((u) => u.isCurrent);
    } else if (filter === 'paid') {
      users = users.filter((u) => u.hasPaidPlan);
    } else if (filter === 'free') {
      users = users.filter((u) => !u.hasPaidPlan);
    }

    users.sort((a, b) => {
      const ta = new Date(a.lastLoginAt || a.updatedAt || a.createdAt || 0).getTime();
      const tb = new Date(b.lastLoginAt || b.updatedAt || b.createdAt || 0).getTime();
      return tb - ta;
    });

    const hasMore = snap.docs.length === limit;
    const nextCursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1].id : null;

    return res.status(200).json({
      users,
      total: totalCount || users.length,
      totalCount: totalCount || users.length,
      chunkCount: users.length,
      hasMore,
      nextCursor,
    });
  } catch (err) {
    console.error('[admin-users] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
