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

  // Rate Limiting
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 60, keyPrefix: 'admin-metrics' })) {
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
    const enrollmentsPromise = db.collectionGroup('enrollments').get().catch((err) => {
      console.warn('[admin-metrics] collectionGroup("enrollments") note:', err.message);
      return null;
    });

    const [usersSnap, purchasesSnap, plansSnap, eventsSnap, enrollmentsSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('purchases').get(),
      db.collection('plans').get(),
      db.collection('events').get(),
      enrollmentsPromise,
    ]);

    const usersMap = new Map();
    usersSnap.docs.forEach((uDoc) => {
      usersMap.set(uDoc.id, uDoc.data());
    });

    // 0. Process enrollments from collectionGroup('enrollments')
    const planEnrollmentsCount = new Map(); // cPlanId -> count
    const planEnrollmentUsers = new Map();  // cPlanId -> Set of user identifiers

    if (enrollmentsSnap && !enrollmentsSnap.empty) {
      enrollmentsSnap.docs.forEach((doc) => {
        const eData = doc.data() || {};
        const st = (eData.status || 'completed').toLowerCase();
        if (st === 'failed' || st === 'refunded') return;

        let rawPlanId = eData.planId;
        if (!rawPlanId && doc.ref?.parent?.parent) {
          rawPlanId = doc.ref.parent.parent.id;
        }
        const cPlanId = canonicalPlanId(rawPlanId);
        if (!cPlanId) return;

        if (!planEnrollmentsCount.has(cPlanId)) {
          planEnrollmentsCount.set(cPlanId, 0);
          planEnrollmentUsers.set(cPlanId, new Set());
        }
        planEnrollmentsCount.set(cPlanId, planEnrollmentsCount.get(cPlanId) + 1);

        const uid = eData.userId || eData.customer?.userId || eData.customer?.email || doc.id;
        if (uid) {
          planEnrollmentUsers.get(cPlanId).add(uid);
        }
      });
    }

    // 1. Group purchases by userId and eventId
    const userPurchasesMap = new Map();
    const eventPurchasesCount = new Map();
    const planPurchasesStats = new Map(); // cPlanId -> { verifiedCount, revenue, userIds: Set }

    // Collect user IDs referenced in purchases for identity hydration
    const referencedUserIds = Array.from(
      new Set(
        purchasesSnap.docs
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

    // Enrich usersMap from purchases customer details if user doc is missing name or email
    purchasesSnap.docs.forEach((d) => {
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
        if (!u.name && !u.displayName && isValidName(pName)) {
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

    // Enrich missing user profiles from Firebase Auth
    await enrichUsersWithAuth(usersMap, referencedUserIds, auth);

    let totalRevenue = 0;
    const purchasesList = [];

    purchasesSnap.docs.forEach((doc) => {
      const data = doc.data();
      let uid = data.userId || data.customer?.userId || '';
      if (!uid && doc.id.startsWith('free_')) {
        const parts = doc.id.split('_');
        if (parts.length >= 4) uid = parts[2];
      }

      if (uid) {
        if (!userPurchasesMap.has(uid)) userPurchasesMap.set(uid, []);
        userPurchasesMap.get(uid).push(data);
      }

      // Event registrations count
      const eventId = data.eventId || data.raw?.eventId || '';
      const rawStatus = (data.status || 'completed').toLowerCase();
      const isFailedOrRefunded = rawStatus === 'failed' || rawStatus === 'refunded';

      if (eventId && !isFailedOrRefunded) {
        eventPurchasesCount.set(eventId, (eventPurchasesCount.get(eventId) || 0) + 1);
      }

      // Financials & Revenue calculation
      const rawAmt = data.financials?.amountPaid ?? data.amount ?? (data.paymentId === 'free' || doc.id.startsWith('free_') ? 0 : 0);
      const amountPaid = typeof rawAmt === 'number' ? rawAmt : (Number(rawAmt) || 0);

      const isCompleted =
        (rawStatus === 'completed' || rawStatus === 'paid' || rawStatus === 'captured' || rawStatus === 'success') &&
        !isFailedOrRefunded;

      if (isCompleted && !isNaN(amountPaid) && amountPaid > 0) {
        totalRevenue += amountPaid;
      }

      // Plan resolution
      let rawPlanId = data.planId || data.raw?.planId || '';
      if (!rawPlanId && (data.itemType === 'plan' || (!eventId && !data.raw?.eventId))) {
        const itemLower = (data.itemName || '').toLowerCase();
        if (itemLower.includes('innovator')) rawPlanId = 'innovators';
        else if (itemLower.includes('learner')) rawPlanId = 'learners';
        else if (itemLower.includes('fellowship') || itemLower.includes('builder')) {
          rawPlanId = itemLower.includes('kit') && !itemLower.includes('no kit') ? 'builder_with_kit' : 'builder_no_kit';
        }
      }
      const cPlanId = canonicalPlanId(rawPlanId);

      if (cPlanId && !isFailedOrRefunded) {
        if (!planPurchasesStats.has(cPlanId)) {
          planPurchasesStats.set(cPlanId, { verifiedCount: 0, revenue: 0, userIds: new Set() });
        }
        const pStat = planPurchasesStats.get(cPlanId);
        pStat.verifiedCount += 1;
        if (!isNaN(amountPaid) && amountPaid > 0) {
          pStat.revenue += amountPaid;
        }
        if (uid) pStat.userIds.add(uid);
      }

      // User lookup for normalized purchase record
      const user = usersMap.get(uid) || {};
      const { userName, userEmail, userPhone, customer } = resolveUserIdentity({
        data,
        user,
        userId: uid,
      });

      const itemType = data.itemType || (eventId ? 'event' : (cPlanId ? 'plan' : 'general'));

      purchasesList.push({
        id: doc.id,
        orderId: data.orderId || doc.id,
        paymentId: data.paymentId || (rawStatus === 'free' ? 'free' : ''),
        userId: uid,
        userName,
        userEmail,
        userPhone,
        planId: cPlanId || '',
        rawPlanId: rawPlanId || '',
        eventId,
        itemName: data.itemName || (cPlanId ? `Mission Vikram: ${cPlanId}` : (eventId ? 'Event Registration' : 'Quantum Veda Access')),
        itemType,
        customer,
        financials: {
          amountPaid,
          currency: data.financials?.currency || data.currency || 'INR',
        },
        status: isFailedOrRefunded ? rawStatus : (rawStatus || 'completed'),
        purchasedAt: data.purchasedAt || data.createdAt || data.updatedAt || '',
      });
    });

    purchasesList.sort((a, b) => {
      const ta = new Date(a.purchasedAt || 0).getTime();
      const tb = new Date(b.purchasedAt || 0).getTime();
      return tb - ta;
    });

    // 2. User metrics
    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    let activeUsers = 0;
    let currentUsers = 0;
    let paidPlanUsers = 0;

    const userPlanEnrollments = new Map(); // cPlanId -> Set of uids

    usersSnap.docs.forEach((doc) => {
      const data = doc.data();
      const uid = doc.id;
      const userPurchases = userPurchasesMap.get(uid) || [];

      const lastLoginTime = parseDateMs(data.lastLoginAt);
      const updatedTime = parseDateMs(data.updatedAt);
      const createdTime = parseDateMs(data.createdAt);

      let latestPurchaseTime = 0;
      userPurchases.forEach((p) => {
        const pTime = parseDateMs(p.purchasedAt || p.createdAt || p.updatedAt);
        if (pTime > latestPurchaseTime) latestPurchaseTime = pTime;
      });

      const lastActiveTime = Math.max(lastLoginTime, updatedTime, createdTime, latestPurchaseTime);
      if (lastActiveTime >= thirtyDaysAgo) activeUsers++;
      if (lastActiveTime >= sevenDaysAgo) currentUsers++;

      // User plans
      const userPlans = new Set();
      if (Array.isArray(data.purchasedPlans)) {
        data.purchasedPlans.forEach((pid) => {
          const c = canonicalPlanId(pid);
          if (c) userPlans.add(c);
        });
      }
      if (data.plan) {
        const c = canonicalPlanId(data.plan);
        if (c) userPlans.add(c);
      }
      if (data.activePlanDetails?.planId) {
        const c = canonicalPlanId(data.activePlanDetails.planId);
        if (c) userPlans.add(c);
      }

      userPurchases.forEach((p) => {
        const st = (p.status || 'completed').toLowerCase();
        if (st !== 'failed' && st !== 'refunded') {
          let rPlan = p.planId || p.raw?.planId || '';
          if (!rPlan && (p.itemType === 'plan' || (!p.eventId && !p.raw?.eventId))) {
            const itemLower = (p.itemName || '').toLowerCase();
            if (itemLower.includes('innovator')) rPlan = 'innovators';
            else if (itemLower.includes('learner')) rPlan = 'learners';
            else if (itemLower.includes('fellowship') || itemLower.includes('builder')) {
              rPlan = itemLower.includes('kit') && !itemLower.includes('no kit') ? 'builder_with_kit' : 'builder_no_kit';
            }
          }
          const c = canonicalPlanId(rPlan);
          if (c) userPlans.add(c);
        }
      });

      if (userPlans.size > 0) {
        paidPlanUsers++;
        userPlans.forEach((c) => {
          if (!userPlanEnrollments.has(c)) userPlanEnrollments.set(c, new Set());
          userPlanEnrollments.get(c).add(uid);
        });
      }
    });

    // 3. Plans Breakdown & Plans Capacity
    const planBreakdown = {};
    let totalPlanCapacity = 0;
    let totalPlanEnrolled = 0;

    plansSnap.docs.forEach((doc) => {
      const data = doc.data();
      const planDocId = doc.id;
      const cId = canonicalPlanId(planDocId);
      const planTitle = data.title || doc.id;

      const pStat = planPurchasesStats.get(cId) || { verifiedCount: 0, revenue: 0, userIds: new Set() };
      const enrollmentsCount = planEnrollmentsCount.get(cId) || 0;
      const uSet = userPlanEnrollments.get(cId) || new Set();
      const eUserSet = planEnrollmentUsers.get(cId) || new Set();

      const uniqueUsers = new Set([...uSet, ...pStat.userIds, ...eUserSet]);
      const enrolled = Math.max(enrollmentsCount, pStat.verifiedCount, uniqueUsers.size);

      const cap = Number(data.pricing?.totalCapacity ?? data.totalCapacity ?? 100);
      totalPlanCapacity += cap;
      totalPlanEnrolled += enrolled;

      // Provide both title and canonical ID keys for chart and table consumers
      planBreakdown[planDocId] = enrolled;
      planBreakdown[planTitle] = enrolled;
      if (cId !== planDocId) {
        planBreakdown[cId] = enrolled;
      }
    });

    // 4. Events Capacity Metrics
    let totalEventCapacity = 0;
    let totalEventSeatsSold = 0;

    eventsSnap.docs.forEach((doc) => {
      const data = doc.data();
      const eventId = doc.id;
      const cap = Number(data.pricing?.capacity ?? data.capacity ?? 100);
      const storedSeats = Number(data.pricing?.seatsSold ?? data.seatsSold ?? 0);
      const dynamicCount = eventPurchasesCount.get(eventId) || 0;
      const seatsSold = storedSeats > 0 ? storedSeats : dynamicCount;

      totalEventCapacity += cap;
      totalEventSeatsSold += seatsSold;
    });

    // 5. Consolidated Capacity Metrics
    const planAvailableSeats = Math.max(0, totalPlanCapacity - totalPlanEnrolled);
    const planOccupancyRate = totalPlanCapacity > 0 ? Math.round((totalPlanEnrolled / totalPlanCapacity) * 100) : 0;

    const eventAvailableSeats = Math.max(0, totalEventCapacity - totalEventSeatsSold);
    const eventOccupancyRate = totalEventCapacity > 0 ? Math.round((totalEventSeatsSold / totalEventCapacity) * 100) : 0;

    const totalCapacity = totalPlanCapacity + totalEventCapacity;
    const totalCommitted = totalPlanEnrolled + totalEventSeatsSold;
    const totalAvailableSeats = planAvailableSeats + eventAvailableSeats;
    const overallOccupancyRate = totalCapacity > 0 ? Math.round((totalCommitted / totalCapacity) * 100) : 0;

    const capacityMetrics = {
      plans: {
        totalCapacity: totalPlanCapacity,
        enrolled: totalPlanEnrolled,
        availableSeats: planAvailableSeats,
        occupancyRate: planOccupancyRate,
      },
      events: {
        totalCapacity: totalEventCapacity,
        seatsSold: totalEventSeatsSold,
        availableSeats: eventAvailableSeats,
        occupancyRate: eventOccupancyRate,
      },
      totalCapacity,
      totalCommitted,
      totalAvailableSeats,
      overallOccupancyRate,
    };

    return res.status(200).json({
      totalUsers: usersSnap.size,
      activeUsers,
      currentUsers,
      paidPlanUsers,
      totalPurchases: purchasesSnap.size,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalPlans: plansSnap.size,
      totalEvents: eventsSnap.size,
      planBreakdown,
      capacityMetrics,
      totalPlanCapacity,
      totalPlanEnrolled,
      totalEventCapacity,
      totalEventSeatsSold,
      planOccupancyRate,
      eventOccupancyRate,
      recentPurchases: purchasesList.slice(0, 5),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[admin-metrics] Error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
