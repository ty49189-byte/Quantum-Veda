const crypto = require('crypto');
const { db } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');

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

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS, PUT');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();

  // Rate Limiting
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 30, keyPrefix: 'admin-plans' })) {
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
    // GET: Fetch plans with chunk pagination, metrics, and enrolled members
    if (req.method === 'GET') {
      const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 50, 1), 100);
      const startAfter = req.query?.startAfter || req.query?.cursor;
      const offset = parseInt(req.query?.offset, 10) || 0;

      let totalCount = 0;
      try {
        const countSnap = await db.collection('plans').count().get();
        totalCount = countSnap.data().count;
      } catch {
        totalCount = 0;
      }

      // Chunk Query: Reverse-chronological plans to protect read quota
      let query = db.collection('plans').orderBy('updatedAt', 'desc');

      if (startAfter) {
        try {
          const cursorDoc = await db.collection('plans').doc(startAfter).get();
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

      // Quota Protection: Fetch only plan-related purchases and enrolled users
      const [plansSnap, purchasesSnap, usersSnap] = await Promise.all([
        query.get(),
        db.collection('purchases').where('itemType', '==', 'plan').get(),
        db.collection('users').where('purchasedPlans', 'array-contains-any', ['builder_no_kit', 'innovators', 'learners', 'builder_with_kit', 'fellowship']).get(),
      ]);

      // 1. Tally verified purchases and revenue per planId
      const planStatsMap = new Map(); // canonicalPlanId -> { verifiedPurchases, revenue, userIds: Set }
      purchasesSnap.docs.forEach((doc) => {
        const p = doc.data();
        let rawPlanId = p.planId || p.raw?.planId || '';
        if (!rawPlanId && (p.itemType === 'plan' || (!p.eventId && !p.raw?.eventId))) {
          const itemLower = (p.itemName || '').toLowerCase();
          if (itemLower.includes('innovator')) rawPlanId = 'innovators';
          else if (itemLower.includes('learner')) rawPlanId = 'learners';
          else if (itemLower.includes('fellowship') || itemLower.includes('builder')) {
            rawPlanId = itemLower.includes('kit') && !itemLower.includes('no kit') ? 'builder_with_kit' : 'builder_no_kit';
          }
        }
        const cPlanId = canonicalPlanId(rawPlanId);
        if (!cPlanId) return;

        const status = (p.status || 'completed').toLowerCase();
        const isVerified =
          (status === 'completed' || status === 'paid' || status === 'captured' || status === 'success' || status === 'free') &&
          status !== 'failed' &&
          status !== 'refunded';
        if (!isVerified) return;

        if (!planStatsMap.has(cPlanId)) {
          planStatsMap.set(cPlanId, { verifiedPurchases: 0, revenue: 0, userIds: new Set() });
        }
        const stats = planStatsMap.get(cPlanId);
        stats.verifiedPurchases += 1;
        const amount = Number(p.financials?.amountPaid ?? p.amount ?? 0);
        if (!isNaN(amount) && amount > 0) {
          stats.revenue += amount;
        }
        if (p.userId && p.userId !== 'unknown') {
          stats.userIds.add(p.userId);
        }
      });

      // 2. Tally enrolled users from users collection
      const userPlanEnrollments = new Map(); // canonicalPlanId -> Set of userIds
      usersSnap.docs.forEach((uDoc) => {
        const u = uDoc.data();
        const uPlans = new Set();
        if (Array.isArray(u.purchasedPlans)) {
          u.purchasedPlans.forEach((pid) => {
            const c = canonicalPlanId(pid);
            if (c) uPlans.add(c);
          });
        }
        if (u.plan) {
          const c = canonicalPlanId(u.plan);
          if (c) uPlans.add(c);
        }
        if (u.activePlanDetails?.planId) {
          const c = canonicalPlanId(u.activePlanDetails.planId);
          if (c) uPlans.add(c);
        }

        uPlans.forEach((c) => {
          if (!userPlanEnrollments.has(c)) {
            userPlanEnrollments.set(c, new Set());
          }
          userPlanEnrollments.get(c).add(uDoc.id);
        });
      });

      const plans = [];

      for (const doc of plansSnap.docs) {
        const data = doc.data();
        const cId = canonicalPlanId(doc.id);

        // Fetch enrollments subcollection summary
        let enrollmentsList = [];
        try {
          const enrollmentsSnap = await doc.ref.collection('enrollments').orderBy('enrolledAt', 'desc').limit(50).get();
          enrollmentsList = enrollmentsSnap.docs.map((e) => {
            const ed = e.data();
            return {
              id: e.id,
              userId: ed.userId || ed.uid || e.id,
              ...ed,
            };
          });
        } catch (subErr) {
          console.warn(`[admin-plans] Subcollection read error for ${doc.id}:`, subErr.message);
        }

        const pStats = planStatsMap.get(cId) || { verifiedPurchases: 0, revenue: 0, userIds: new Set() };
        const uSet = userPlanEnrollments.get(cId) || new Set();

        const combinedUserIds = new Set([...uSet, ...pStats.userIds]);
        enrollmentsList.forEach((e) => {
          if (e.userId && e.userId !== 'unknown') combinedUserIds.add(e.userId);
        });

        const storedEnrolled = Number(data.pricing?.membersEnrolled ?? data.membersEnrolled ?? 0);
        const enrolledStudents = Math.max(combinedUserIds.size, pStats.verifiedPurchases, storedEnrolled);
        const verifiedPurchases = pStats.verifiedPurchases;
        const revenue = Math.round(pStats.revenue * 100) / 100;

        const totalCapacity = typeof data.pricing?.totalCapacity === 'number'
          ? data.pricing.totalCapacity
          : (typeof data.totalCapacity === 'number' ? data.totalCapacity : 100);

        const availableSeats = Math.max(0, totalCapacity - enrolledStudents);

        const pricing = {
          currency: data.pricing?.currency || 'INR',
          earlyBirdPrice: typeof data.pricing?.earlyBirdPrice === 'number' ? data.pricing.earlyBirdPrice : 0,
          regularPrice: typeof data.pricing?.regularPrice === 'number' ? data.pricing.regularPrice : 0,
          earlyBirdLimit: typeof data.pricing?.earlyBirdLimit === 'number' ? data.pricing.earlyBirdLimit : 10,
          ...(data.pricing || {}),
          membersEnrolled: enrolledStudents,
          totalCapacity,
          availableSeats,
        };

        plans.push({
          id: doc.id,
          userId: data.userId || data.createdBy || '',
          ...data,
          verifiedPurchases,
          enrolledStudents,
          membersEnrolled: enrolledStudents,
          revenue,
          availableSeats,
          totalCapacity,
          pricing,
          aliases: doc.id === 'builder_no_kit' ? ['fellowship', 'builder_digital', 'builder'] : [],
          enrollments: enrollmentsList,
        });
      }

      // Check if client requested specific plan via query, e.g., ?planId=fellowship
      const reqPlanId = req.query?.planId;
      if (reqPlanId) {
        const canonicalReq = canonicalPlanId(reqPlanId);
        const filtered = plans.filter(
          (p) =>
            p.id === canonicalReq ||
            p.id === reqPlanId ||
            (p.aliases && p.aliases.includes(reqPlanId.toLowerCase()))
        );
        if (filtered.length > 0) {
          return res.status(200).json({
            plans: filtered,
            total: filtered.length,
            totalCount: filtered.length,
            chunkCount: filtered.length,
            hasMore: false,
            nextCursor: null,
          });
        }
      }

      const hasMore = plansSnap.docs.length === limit;
      const nextCursor = plansSnap.docs.length > 0 ? plansSnap.docs[plansSnap.docs.length - 1].id : null;

      return res.status(200).json({
        plans,
        total: totalCount || plans.length,
        totalCount: totalCount || plans.length,
        chunkCount: plans.length,
        hasMore,
        nextCursor,
      });
    }

    // PUT: Update plan configuration, pricing, limits, duration, or time-limited campaign
    if (req.method === 'PUT') {
      const { planId: rawPlanId, pricing, campaign, durationMonths, durationLabel, status, features, description } = req.body || {};

      if (!rawPlanId) {
        return res.status(400).json({ error: 'Missing planId in request body' });
      }

      const planId = canonicalPlanId(rawPlanId) || rawPlanId;
      const planRef = db.collection('plans').doc(planId);
      let planDoc = await planRef.get();

      if (!planDoc.exists && planId !== rawPlanId) {
        const rawRef = db.collection('plans').doc(rawPlanId);
        const rawDoc = await rawRef.get();
        if (rawDoc.exists) {
          planDoc = rawDoc;
        }
      }

      if (!planDoc.exists) {
        return res.status(404).json({ error: `Plan '${rawPlanId}' not found` });
      }

      const updates = {
        updatedAt: new Date().toISOString()
      };

      if (pricing && typeof pricing === 'object') {
        const existingPricing = planDoc.data()?.pricing || {};
        updates.pricing = {
          ...existingPricing,
          currency: pricing.currency || existingPricing.currency || 'INR',
          earlyBirdPrice: typeof pricing.earlyBirdPrice === 'number' ? pricing.earlyBirdPrice : existingPricing.earlyBirdPrice,
          regularPrice: typeof pricing.regularPrice === 'number' ? pricing.regularPrice : existingPricing.regularPrice,
          earlyBirdLimit: typeof pricing.earlyBirdLimit === 'number' ? pricing.earlyBirdLimit : existingPricing.earlyBirdLimit,
          membersEnrolled: typeof pricing.membersEnrolled === 'number' ? pricing.membersEnrolled : (existingPricing.membersEnrolled || 0),
          totalCapacity: typeof pricing.totalCapacity === 'number' ? pricing.totalCapacity : existingPricing.totalCapacity
        };
      }

      if (campaign && typeof campaign === 'object') {
        const existingCampaign = planDoc.data()?.campaign || {};
        updates.campaign = {
          ...existingCampaign,
          isTimeLimited: Boolean(campaign.isTimeLimited),
          flashSaleStartsAt: campaign.flashSaleStartsAt || null,
          flashSaleExpiresAt: campaign.flashSaleExpiresAt || null
        };
      }

      if (typeof durationMonths === 'number') updates.durationMonths = durationMonths;
      if (typeof durationLabel === 'string') updates.durationLabel = durationLabel;
      if (typeof status === 'string') updates.status = status;
      if (typeof description === 'string') updates.description = description;
      if (Array.isArray(features)) updates.features = features;

      await planRef.update(updates);
      const updatedDoc = await planRef.get();

      return res.status(200).json({
        success: true,
        message: `Plan '${planId}' updated successfully`,
        plan: { id: updatedDoc.id, ...updatedDoc.data() }
      });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[admin-plans] Internal error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
};
