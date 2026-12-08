const crypto = require('crypto');
const { db, auth } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');
const { resolveUserIdentity, enrichUsersWithAuth, isValidName } = require('../lib/identity');

const ADMIN_SECRET = process.env.ADMIN_KEY || 'eventupdate@quantumveda';

function safeCompare(candidate, secret) {
  if (typeof candidate !== 'string' || typeof secret !== 'string') return false;
  const hashCandidate = crypto.createHash('sha256').update(candidate.trim()).digest();
  const hashSecret = crypto.createHash('sha256').update(secret.trim()).digest();
  return crypto.timingSafeEqual(hashCandidate, hashSecret);
}

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // Rate Limiting: 60 requests per minute
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 60, keyPrefix: 'admin-purchases' })) {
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
    const { search, status, itemType } = req.query || {};

    let totalCount = 0;
    try {
      const countSnap = await db.collection('purchases').count().get();
      totalCount = countSnap.data().count;
    } catch {
      totalCount = 0;
    }

    // Chunk Query: Latest records first, protecting read quota
    let query = db.collection('purchases').orderBy('purchasedAt', 'desc');

    if (startAfter) {
      try {
        const cursorDoc = await db.collection('purchases').doc(startAfter).get();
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

    // Relational Quota Protection: Fetch only referenced users via batch RPC
    const userIds = Array.from(
      new Set(
        snap.docs
          .map((d) => {
            const data = d.data();
            let uid = data.userId || data.customer?.userId || '';
            if (!uid && d.id.startsWith('free_')) {
              const parts = d.id.split('_');
              if (parts.length >= 4) uid = parts[2];
            }
            return uid;
          })
          .filter(Boolean)
      )
    );

    const usersMap = new Map();
    if (userIds.length > 0) {
      for (let i = 0; i < userIds.length; i += 30) {
        const batch = userIds.slice(i, i + 30);
        const docRefs = batch.map((uid) => db.collection('users').doc(uid));
        const userDocs = await db.getAll(...docRefs);
        userDocs.forEach((uDoc) => {
          if (uDoc.exists) usersMap.set(uDoc.id, uDoc.data());
        });
      }

      // Batch hydration enrichment: check if user document is missing name or email, enrich from purchases data
      snap.docs.forEach((d) => {
        const data = d.data();
        let uid = data.userId || data.customer?.userId || '';
        if (!uid && d.id.startsWith('free_')) {
          const parts = d.id.split('_');
          if (parts.length >= 4) uid = parts[2];
        }
        if (uid) {
          const u = usersMap.get(uid) || {};
          const pName = data.userName || data.customer?.name || data.name || data.raw?.customer?.name;
          const pEmail = data.userEmail || data.customer?.email || data.email || data.raw?.customer?.email;
          const pPhone = data.userPhone || data.customer?.contact || data.customer?.phone || data.phone || data.raw?.customer?.contact;

          let updated = false;
          if ((!u.name && !u.displayName) && isValidName(pName)) {
            u.name = pName;
            u.displayName = pName;
            updated = true;
          }
          if (!u.email && pEmail) {
            u.email = pEmail;
            updated = true;
          }
          if (!u.phone && !u.contact && pPhone) {
            u.phone = pPhone;
            u.contact = pPhone;
            updated = true;
          }
          if (updated || !usersMap.has(uid)) {
            usersMap.set(uid, u);
          }
        }
      });

      // Enrich from Firebase Auth for users missing name or email
      await enrichUsersWithAuth(usersMap, userIds, auth);
    }

    let purchases = snap.docs.map((d) => {
      const data = d.data();

      // Resolve user reference
      let userId = data.userId || data.customer?.userId || '';
      if (!userId && d.id.startsWith('free_')) {
        const parts = d.id.split('_');
        if (parts.length >= 4) {
          userId = parts[2];
        }
      }

      const user = usersMap.get(userId) || {};
      const { userName, userEmail, userPhone, customer } = resolveUserIdentity({
        data,
        user,
        userId,
      });

      // Resolve and normalize planId
      let rawPlanId = data.planId || data.raw?.planId || '';
      if (!rawPlanId && (data.itemType === 'plan' || (!data.eventId && !data.raw?.eventId))) {
        const itemLower = (data.itemName || '').toLowerCase();
        if (itemLower.includes('innovator')) rawPlanId = 'innovators';
        else if (itemLower.includes('learner')) rawPlanId = 'learners';
        else if (itemLower.includes('fellowship') || itemLower.includes('builder')) {
          rawPlanId = itemLower.includes('kit') && !itemLower.includes('no kit') ? 'builder_with_kit' : 'builder_no_kit';
        }
      }
      const canonicalPlanId = rawPlanId === 'fellowship' ? 'builder_no_kit' : rawPlanId;
      const planId = canonicalPlanId || '';

      // Resolve eventId
      const eventId = data.eventId || data.raw?.eventId || '';

      // Item type
      const itemTypeResolved = data.itemType || (eventId ? 'event' : (planId ? 'plan' : 'general'));

      // Financials
      const rawAmt = data.financials?.amountPaid ?? data.amount ?? (data.paymentId === 'free' || d.id.startsWith('free_') ? 0 : 0);
      const amountPaid = typeof rawAmt === 'number' ? rawAmt : (Number(rawAmt) || 0);
      const financials = {
        amountPaid: isNaN(amountPaid) ? 0 : amountPaid,
        currency: data.financials?.currency || data.currency || 'INR',
      };

      // Status
      let rawStatus = (data.status || '').toLowerCase();
      let statusResolved = 'completed';
      if (rawStatus === 'failed') {
        statusResolved = 'failed';
      } else if (rawStatus === 'refunded') {
        statusResolved = 'refunded';
      } else if (rawStatus === 'free' || (financials.amountPaid === 0 && (data.paymentId === 'free' || d.id.startsWith('free_')))) {
        statusResolved = rawStatus === 'free' ? 'free' : 'completed';
      } else {
        statusResolved = rawStatus || 'completed';
      }

      // Timestamp
      const purchasedAt = data.purchasedAt || data.createdAt || data.updatedAt || '';

      return {
        id: d.id,
        orderId: data.orderId || d.id,
        paymentId: data.paymentId || (statusResolved === 'free' ? 'free' : ''),
        userId,
        userName,
        userEmail,
        userPhone,
        planId,
        rawPlanId: rawPlanId || planId,
        eventId,
        trackId: data.trackId || (planId.includes('learners') ? 'learners' : (planId.includes('innovators') ? 'innovators' : (planId.includes('builder') ? 'builder' : ''))),
        itemName: data.itemName || (planId ? `Mission Vikram: ${planId}` : (eventId ? 'Event Registration' : 'Quantum Veda Access')),
        itemType: itemTypeResolved,
        customer: {
          userId: userId || '',
          name: userName || (userId ? `User ${userId.slice(0, 8)}` : 'Customer'),
          email: userEmail || '',
          contact: userPhone || '',
          phone: userPhone || '',
        },
        financials,
        refundDetails: data.refundDetails || null,
        status: statusResolved,
        purchasedAt,
        expiresAt: data.expiresAt || '',
        raw: data,
      };
    });

    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      purchases = purchases.filter(
        (p) =>
          p.orderId.toLowerCase().includes(q) ||
          p.paymentId.toLowerCase().includes(q) ||
          p.userId.toLowerCase().includes(q) ||
          p.userName.toLowerCase().includes(q) ||
          p.userEmail.toLowerCase().includes(q) ||
          (p.userPhone && p.userPhone.toLowerCase().includes(q)) ||
          p.itemName.toLowerCase().includes(q) ||
          (p.planId && p.planId.toLowerCase().includes(q)) ||
          (p.rawPlanId && p.rawPlanId.toLowerCase().includes(q)) ||
          (p.eventId && p.eventId.toLowerCase().includes(q))
      );
    }

    if (status && status !== 'all') {
      purchases = purchases.filter(
        (p) => p.status.toLowerCase() === status.toLowerCase()
      );
    }

    if (itemType && itemType !== 'all') {
      purchases = purchases.filter(
        (p) => p.itemType.toLowerCase() === itemType.toLowerCase()
      );
    }

    purchases.sort((a, b) => {
      const ta = new Date(a.purchasedAt || 0).getTime();
      const tb = new Date(b.purchasedAt || 0).getTime();
      return tb - ta;
    });

    const hasMore = snap.docs.length === limit;
    const nextCursor = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1].id : null;

    return res.status(200).json({
      purchases,
      total: totalCount || purchases.length,
      totalCount: totalCount || purchases.length,
      chunkCount: purchases.length,
      hasMore,
      nextCursor,
    });
  } catch (err) {
    console.error('[admin-purchases] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
