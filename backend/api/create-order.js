const Razorpay = require('razorpay');
const { db, auth } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');
const { isValidName, deriveNameFromEmail } = require('../lib/identity');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

/* Supported Mission Vikram Plans & Fallback Specs */
const FALLBACK_PLANS = {
  learners: {
    id: 'learners',
    trackId: 'learners',
    name: 'Mission Vikram: Learners Program',
    durationMonths: 3,
    earlyBirdPrice: 50,
    regularPrice: 99,
    earlyBirdLimit: 30,
    currency: 'INR',
  },
  innovators: {
    id: 'innovators',
    trackId: 'innovators',
    name: 'Mission Vikram: Innovators Program',
    durationMonths: 6,
    earlyBirdPrice: 399,
    regularPrice: 599,
    earlyBirdLimit: 20,
    currency: 'INR',
  },
  builder_no_kit: {
    id: 'builder_no_kit',
    trackId: 'builder',
    name: 'Mission Vikram: Builder Program (Digital Track)',
    durationMonths: 12,
    earlyBirdPrice: 999,
    regularPrice: 1999,
    earlyBirdLimit: 10,
    currency: 'INR',
  },
  builder_with_kit: {
    id: 'builder_with_kit',
    trackId: 'builder',
    name: 'Mission Vikram: Builder Program (With Hardware Kit)',
    durationMonths: 12,
    earlyBirdPrice: 1499,
    regularPrice: 2299,
    earlyBirdLimit: 10,
    currency: 'INR',
  },
};

const inFlightOrderLocks = new Map();
const ORDER_LOCK_EXPIRY_MS = 10000;

const normalizePlanId = (id, reqAmount) => {
  if (!id || typeof id !== 'string') return null;
  const cleaned = id.toLowerCase().trim().replace(/[-_]program$/, '');
  if (cleaned === 'fellowship') return 'builder_no_kit';
  if (cleaned === 'builder') {
    /* If client requested amount indicates with-kit (e.g. 1499 or 2299), resolve to builder_with_kit */
    const amt = Number(reqAmount);
    if (amt === 1499 || amt === 149900 || amt === 2299 || amt === 229900) {
      return 'builder_with_kit';
    }
    return 'builder_no_kit';
  }
  if (cleaned === 'builder_kit' || cleaned === 'builder-kit' || cleaned === 'builderwithkit') {
    return 'builder_with_kit';
  }
  if (cleaned === 'builder_digital' || cleaned === 'builder-digital' || cleaned === 'builderdigital') {
    return 'builder_no_kit';
  }
  return cleaned;
};

module.exports = async (req, res) => {
  /* CORS Headers */
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  
  /* Rate Limiting (15 req/min) */
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 15, keyPrefix: 'create-order' })) {
    return;
  }
  
  try {
    /* Authoritative Token Verification */
    let authenticatedUid = null;
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const idToken = authHeader.split('Bearer ')[1];
      if (auth && typeof auth.verifyIdToken === 'function') {
        try {
          const decoded = await auth.verifyIdToken(idToken);
          authenticatedUid = decoded?.uid;
        } catch (tokenErr) {
          console.warn('[create-order] Token verification note:', tokenErr.message);
        }
      }
    }

    const { eventId, planId, userId, amount, name, email, phone, contact, customer } = req.body || {};
    const resolvedUserId = authenticatedUid || userId || '';

    /* Resolve customer identity parameters • ensure name, email, phone are captured */
    let candidateName = String(name || customer?.name || '').trim();
    let candidateEmail = String(email || customer?.email || '').trim();
    let candidatePhone = String(phone || contact || customer?.contact || customer?.phone || '').trim();

    if (resolvedUserId && resolvedUserId !== 'unknown' && resolvedUserId !== 'guest') {
      if ((!candidateName || !candidateEmail) && auth && typeof auth.getUser === 'function') {
        try {
          const authUser = await auth.getUser(resolvedUserId);
          if (authUser) {
            if (!candidateName && authUser.displayName) candidateName = authUser.displayName.trim();
            if (!candidateEmail && authUser.email) candidateEmail = authUser.email.trim();
            if (!candidatePhone && authUser.phoneNumber) candidatePhone = authUser.phoneNumber.trim();
          }
        } catch (uErr) {
          /* Fallback gracefully */
        }
      }
      if ((!candidateName || !candidateEmail) && db) {
        try {
          const uDoc = await db.collection('users').doc(resolvedUserId).get();
          if (uDoc.exists) {
            const uData = uDoc.data() || {};
            if (!candidateName && (uData.name || uData.displayName)) candidateName = String(uData.name || uData.displayName).trim();
            if (!candidateEmail && uData.email) candidateEmail = String(uData.email).trim();
            if (!candidatePhone && (uData.phone || uData.contact)) candidatePhone = String(uData.phone || uData.contact).trim();
          }
        } catch (uDocErr) {
          /* Fallback gracefully */
        }
      }
    }

    if (!isValidName(candidateName) && candidateEmail) {
      candidateName = deriveNameFromEmail(candidateEmail);
    }

    if (!eventId && !planId) {
      return res.status(400).json({ error: 'Missing eventId or planId' });
    }

    if (eventId && planId) {
      return res.status(400).json({ error: 'Provide either eventId or planId, not both' });
    }

    /* In-Flight Concurrency Lock: Prevent simultaneous duplicate order creations */
    const targetItemKey = planId ? `plan:${normalizePlanId(planId, amount) || planId}` : `event:${eventId}`;
    const clientKey = resolvedUserId || req.headers?.['x-forwarded-for'] || req.socket?.remoteAddress || 'guest';
    const orderLockKey = `${clientKey}:${targetItemKey}`;

    const existingLock = inFlightOrderLocks.get(orderLockKey);
    const lockNow = Date.now();
    if (existingLock && (lockNow - existingLock) < ORDER_LOCK_EXPIRY_MS) {
      return res.status(429).json({
        error: 'Order creation already in progress for this item. Please wait a moment.',
        retryAfter: Math.max(1, Math.ceil((ORDER_LOCK_EXPIRY_MS - (lockNow - existingLock)) / 1000))
      });
    }
    inFlightOrderLocks.set(orderLockKey, lockNow);

    try {
      /* 1. Mission Vikram Plan Order Creation (Dynamic Early-Bird & Counter Validation) */
    if (planId) {
      const normalizedPlanId = normalizePlanId(planId, amount);
      let planConfig = FALLBACK_PLANS[normalizedPlanId];

      if (!planConfig) {
        return res.status(400).json({
          error: `Invalid planId: '${planId}'. Supported plans: learners, innovators, builder_no_kit, builder_with_kit`
        });
      }

      /* Live lookup from Firestore plans collection for authoritative counters and pricing */
      if (db) {
        try {
          const planDoc = await db.collection('plans').doc(normalizedPlanId).get();
          if (planDoc.exists) {
            const data = planDoc.data() || {};
            const p = data.pricing || {};
            planConfig = {
              ...planConfig,
              name: data.title || planConfig.name,
              durationMonths: data.durationMonths || planConfig.durationMonths,
              earlyBirdPrice: typeof p.earlyBirdPrice === 'number' ? p.earlyBirdPrice : planConfig.earlyBirdPrice,
              regularPrice: typeof p.regularPrice === 'number' ? p.regularPrice : planConfig.regularPrice,
              earlyBirdLimit: typeof p.earlyBirdLimit === 'number' ? p.earlyBirdLimit : planConfig.earlyBirdLimit,
              membersEnrolled: typeof p.membersEnrolled === 'number' ? p.membersEnrolled : 0,
              campaign: data.campaign || {},
              status: data.status || 'active'
            };
          }
        } catch (fetchErr) {
          console.warn('[create-order] Live plan fetch warning, using fallback config:', fetchErr.message);
        }
      }

      if (planConfig.status === 'paused' || planConfig.status === 'sold_out') {
        return res.status(400).json({ error: `Plan '${planConfig.name}' is currently ${planConfig.status}.` });
      }

      /* Check for active duplicate subscription before proceeding */
      if (resolvedUserId && db) {
        try {
          const userDoc = await db.collection('users').doc(resolvedUserId).get();
          let activePlan = null;
          let activeExpiresAt = null;

          if (userDoc.exists) {
            const uData = userDoc.data() || {};
            if (uData.activePlanDetails) {
              const ap = uData.activePlanDetails;
              let exp = ap.expiresAt ? new Date(ap.expiresAt) : null;
              if (!exp && ap.enrolledAt) {
                const dur = typeof ap.durationMonths === 'number'
                  ? ap.durationMonths
                  : (planConfig.durationMonths || 3);
                exp = new Date(ap.enrolledAt);
                exp.setMonth(exp.getMonth() + dur);
              }
              if (exp && exp > new Date()) {
                activePlan = ap;
                activeExpiresAt = exp;
              }
            }
          }

          /* Also check purchases collection for user's past plan purchases to calculate expiration if activePlanDetails was not set on older purchases */
          if (!activePlan || (activePlan.planId !== normalizedPlanId && normalizePlanId(activePlan.planId, amount) !== normalizedPlanId)) {
            const purchasesSnap = await db.collection('purchases').where('userId', '==', resolvedUserId).get();
            if (!purchasesSnap.empty) {
              for (const docSnap of purchasesSnap.docs) {
                const p = docSnap.data() || {};
                const status = (p.status || '').toLowerCase();
                const isPaid = status === 'completed' || status === 'success' || status === 'captured' || status === 'paid' || !p.status;
                if (!isPaid) continue;

                const isPlan = p.itemType === 'plan' || !!p.planId || (p.itemName && p.itemName.toLowerCase().includes('mission vikram'));
                if (!isPlan) continue;

                const pPlanId = normalizePlanId(p.planId || p.itemName, p.financials?.amountPaid || p.amount);
                if (!pPlanId) continue;

                let pExpiresAt = p.expiresAt ? new Date(p.expiresAt) : null;
                if (!pExpiresAt && (p.purchasedAt || p.createdAt)) {
                  const durMonths = typeof p.durationMonths === 'number'
                    ? p.durationMonths
                    : (pPlanId.includes('learner') ? 3 : (pPlanId.includes('innovator') ? 6 : 12));
                  pExpiresAt = new Date(p.purchasedAt || p.createdAt);
                  pExpiresAt.setMonth(pExpiresAt.getMonth() + durMonths);
                }

                if (pExpiresAt && pExpiresAt > new Date()) {
                  if (pPlanId === normalizedPlanId || normalizePlanId(pPlanId, amount) === normalizedPlanId) {
                    activePlan = {
                      planId: pPlanId,
                      trackId: p.trackId || (pPlanId.includes('learner') ? 'learners' : (pPlanId.includes('innovator') ? 'innovators' : 'builder')),
                      expiresAt: pExpiresAt.toISOString()
                    };
                    activeExpiresAt = pExpiresAt;
                    break;
                  } else if (!activePlan) {
                    activePlan = {
                      planId: pPlanId,
                      trackId: p.trackId || (pPlanId.includes('learner') ? 'learners' : (pPlanId.includes('innovator') ? 'innovators' : 'builder')),
                      expiresAt: pExpiresAt.toISOString()
                    };
                    activeExpiresAt = pExpiresAt;
                  }
                }
              }
            }
          }

          /* If active unexpired plan exists, evaluate upgrade vs same-tier duplicate */
          if (activePlan && activeExpiresAt && activeExpiresAt > new Date()) {
            const currentPlanId = activePlan.planId || activePlan.trackId;
            const currentNormalized = normalizePlanId(currentPlanId, amount);

            const getTierRank = (pId) => {
              if (!pId) return 0;
              const s = String(pId).toLowerCase();
              if (s.includes('builder') || s.includes('fellowship')) return 3;
              if (s.includes('innovator')) return 2;
              if (s.includes('learner')) return 1;
              return 0;
            };

            const currentTier = getTierRank(currentNormalized);
            const targetTier = getTierRank(normalizedPlanId);

            /* Allow upgrades to a higher tier */
            const isUpgrade = targetTier > currentTier;

            if (!isUpgrade) {
              const isSameTier = currentTier === targetTier || currentNormalized === normalizedPlanId || activePlan.planId === normalizedPlanId;
              if (isSameTier) {
                const formattedDate = activeExpiresAt.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });
                return res.status(400).json({
                  error: `You already have an active subscription for this plan (valid until ${formattedDate}). You do not need to purchase it again. If you wish to switch tracks, please choose an upgrade tier.`
                });
              }
            }
          }
        } catch (subCheckErr) {
          console.warn('[create-order] Active subscription pre-check note:', subCheckErr.message);
        }
      }

      /* Check early-bird slot availability & campaign deadlines */
      const enrolled = planConfig.membersEnrolled || 0;
      const isSlotsAvailable = enrolled < planConfig.earlyBirdLimit;
      const now = new Date();
      const campaign = planConfig.campaign || {};
      const isTimeValid = !campaign.isTimeLimited || (!campaign.flashSaleExpiresAt || new Date(campaign.flashSaleExpiresAt) > now);

      const isEarlyBirdActive = isSlotsAvailable && isTimeValid;
      const authoritativeCost = isEarlyBirdActive ? planConfig.earlyBirdPrice : planConfig.regularPrice;

      /* Validate client-submitted amount (if supplied) to ensure no underpayment */
      if (amount !== undefined) {
        const reqAmount = Number(amount);
        const expectedPaise = authoritativeCost * 100;
        const regularPaise = planConfig.regularPrice * 100;
        
        /* Accept either authoritativeCost or regularPrice (both in INR and paise) */
        const isMatch = reqAmount === authoritativeCost || 
                        reqAmount === expectedPaise || 
                        reqAmount === planConfig.regularPrice || 
                        reqAmount === regularPaise;

        if (!isMatch) {
          return res.status(400).json({
            error: `Price changed or invalid for '${planConfig.name}'. Current rate: ₹${authoritativeCost}`
          });
        }
      }

      const amountInPaise = authoritativeCost * 100;
      const options = {
        amount: amountInPaise,
        currency: planConfig.currency || 'INR',
        receipt: `rcpt_plan_${normalizedPlanId}_${Date.now()}`.slice(0, 40),
        notes: {
          itemType: 'plan',
          planId: normalizedPlanId,
          trackId: planConfig.trackId,
          userId: resolvedUserId,
          name: candidateName,
          email: candidateEmail,
          phone: candidatePhone,
          contact: candidatePhone,
          studentName: candidateName,
          isEarlyBird: String(isEarlyBirdActive),
          durationMonths: String(planConfig.durationMonths),
          authoritativeCost: String(authoritativeCost)
        }
      };

      const order = await razorpay.orders.create(options);
      return res.status(200).json({
        ...order,
        pricingDetails: {
          planId: normalizedPlanId,
          trackId: planConfig.trackId,
          isEarlyBird: isEarlyBirdActive,
          cost: authoritativeCost,
          durationMonths: planConfig.durationMonths,
          earlyBirdLimit: planConfig.earlyBirdLimit,
          membersEnrolled: enrolled
        }
      });
    }

    /* 2. Event Order Creation */
    /* Check if user already holds an active plan or is already registered */
    if (eventId && resolvedUserId && db) {
      try {
        let isPlanUnlocked = false;
        let isAlreadyRegistered = false;

        const userDoc = await db.collection('users').doc(resolvedUserId).get();
        if (userDoc.exists) {
          const uData = userDoc.data() || {};
          const uRegs = Array.isArray(uData.registeredEvents) ? uData.registeredEvents : [];
          if (uData.activePlanDetails?.expiresAt && new Date(uData.activePlanDetails.expiresAt) > new Date()) {
            isPlanUnlocked = true;
          }
          if (uRegs.includes(eventId)) isAlreadyRegistered = true;
        }

        if (!isPlanUnlocked) {
          const purchasesSnap = await db.collection('purchases').where('userId', '==', resolvedUserId).get();
          if (!purchasesSnap.empty) {
            for (const docSnap of purchasesSnap.docs) {
              const p = docSnap.data();
              const status = (p.status || '').toLowerCase();
              const isPaid = status === 'completed' || status === 'success' || status === 'captured' || status === 'paid' || p.paymentId === 'free' || !p.status;
              if (isPaid) {
                if (p.itemType === 'plan' || !!p.planId || (p.itemName && p.itemName.toLowerCase().includes('mission vikram'))) {
                  let pExp = p.expiresAt ? new Date(p.expiresAt) : null;
                  if (!pExp && (p.purchasedAt || p.createdAt)) {
                    const dur = typeof p.durationMonths === 'number' ? p.durationMonths : 3;
                    pExp = new Date(p.purchasedAt || p.createdAt);
                    pExp.setMonth(pExp.getMonth() + dur);
                  }
                  if (pExp && pExp > new Date()) {
                    isPlanUnlocked = true;
                    break;
                  }
                }
                if (p.eventId === eventId) {
                  isAlreadyRegistered = true;
                }
              }
            }
          }
        }

        if (isPlanUnlocked || isAlreadyRegistered) {
          const cleanUserId = resolvedUserId && resolvedUserId !== 'unknown' ? resolvedUserId : 'guest';
          return res.status(200).json({
            id: `plan_unlocked_${eventId}_${cleanUserId}`,
            amount: 0,
            currency: 'INR',
            isFree: true,
            isPlanUnlocked: isPlanUnlocked,
            userName: candidateName,
            userEmail: candidateEmail,
            userPhone: candidatePhone,
            customer: {
              name: candidateName,
              email: candidateEmail,
              contact: candidatePhone,
              phone: candidatePhone,
              userId: cleanUserId
            }
          });
        }
      } catch (checkErr) {
        console.warn('[create-order] Entitlement pre-check note:', checkErr.message);
      }
    }

    const eventRef = db.collection('events').doc(eventId);
    const eventSnap = await eventRef.get();
    
    /* Verify event exists and is Published */
    if (!eventSnap.exists) return res.status(404).json({ error: 'Event not found' });
    const eventData = eventSnap.data();
    if (eventData.cmsState?.status !== 'Published') {
      return res.status(403).json({ error: 'Event is not published' });
    }
    
    /* Verify capacity */
    const { pricing } = eventData;
    if (pricing && pricing.seatsSold >= pricing.capacity) {
      return res.status(409).json({ error: 'Event is sold out' });
    }
    
    /* Extract cost */
    const amountInPaise = (pricing?.cost || 0) * 100;
    
    if (amountInPaise === 0) {
      /* Free event • return mock order with identity */
      const cleanUserId = resolvedUserId && resolvedUserId !== 'unknown' ? resolvedUserId : 'guest';
      return res.status(200).json({
        id: `free_order_${eventId}_${cleanUserId}`,
        amount: 0,
        currency: pricing?.currency || 'INR',
        isFree: true,
        userName: candidateName,
        userEmail: candidateEmail,
        userPhone: candidatePhone,
        customer: {
          name: candidateName,
          email: candidateEmail,
          contact: candidatePhone,
          phone: candidatePhone,
          userId: cleanUserId
        }
      });
    }

    /* Create Razorpay order */
    const options = {
      amount: amountInPaise,
      currency: pricing.currency || 'INR',
      receipt: `rcpt_${eventId}_${Date.now()}`.slice(0, 40),
      notes: {
        itemType: 'event',
        eventId: eventId,
        userId: resolvedUserId,
        name: candidateName,
        email: candidateEmail,
        phone: candidatePhone,
        contact: candidatePhone,
        studentName: candidateName
      }
    };

    const order = await razorpay.orders.create(options);
    return res.status(200).json(order);
    } finally {
      inFlightOrderLocks.delete(orderLockKey);
    }
  } catch (error) {
    console.error('Create order error:', error);
    return res.status(500).json({ error: error.message });
  }
};

module.exports._inFlightOrderLocks = inFlightOrderLocks;
