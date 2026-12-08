const Razorpay = require('razorpay');
const crypto = require('crypto');
const { db, FieldValue, auth } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');
const { isValidName, deriveNameFromEmail } = require('../lib/identity');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

const PLAN_NAMES = {
  learners: 'Mission Vikram: Learners Program',
  innovators: 'Mission Vikram: Innovators Program',
  builder_no_kit: 'Mission Vikram: Builder Program (Digital Track)',
  builder_with_kit: 'Mission Vikram: Builder Program (With Hardware Kit)',
  builder: 'Mission Vikram: Builder Program',
  fellowship: 'Mission Vikram: Builder Program'
};

const normalizePlanId = (id) => {
  if (!id || typeof id !== 'string') return null;
  const cleaned = id.toLowerCase().trim().replace(/[-_]program$/, '');
  if (cleaned === 'fellowship') return 'builder_no_kit';
  if (cleaned === 'builder') return 'builder_no_kit';
  if (cleaned === 'builder_kit' || cleaned === 'builder-kit' || cleaned === 'builderwithkit') return 'builder_with_kit';
  if (cleaned === 'builder_digital' || cleaned === 'builder-digital' || cleaned === 'builderdigital') return 'builder_no_kit';
  return cleaned;
};

module.exports = async (req, res) => {
  /* CORS Headers */
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  /* Rate Limiting (20 req/min) */
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 20, keyPrefix: 'verify-payment' })) {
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
          console.warn('[verify-payment] Token verification note:', tokenErr.message);
        }
      }
    }

    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature, 
      isFree, 
      eventId: reqEventId, 
      planId: reqPlanId, 
      userId: reqUserId 
    } = req.body || {};

    const effectiveUserId = authenticatedUid || reqUserId || '';
    let cleanUserId = effectiveUserId && effectiveUserId !== 'unknown' ? effectiveUserId : 'guest';
    
    /* Fetch authUser outside transaction (Directive 31: zero external network calls inside runTransaction) */
    let authUser = null;
    if (cleanUserId && cleanUserId !== 'guest' && cleanUserId !== 'unknown') {
      try {
        if (auth && typeof auth.getUser === 'function') {
          authUser = await auth.getUser(cleanUserId);
        }
      } catch (authErr) {
        /* Proceed gracefully */
      }
    }

    /* 1. Free event or plan-unlocked registration flow */
    if (isFree) {
      if (!reqEventId) {
        return res.status(400).json({ error: 'Missing eventId for free registration' });
      }

      const eventRef = db.collection('events').doc(reqEventId);
      const purchaseDocId = razorpay_order_id || 'free_' + reqEventId + '_' + cleanUserId;
      const purchaseRef = db.collection('purchases').doc(purchaseDocId);
      const userRef = cleanUserId !== 'guest' ? db.collection('users').doc(cleanUserId) : null;
      
      /* Pre-check for plan entitlement across purchases ledger */
      let isPlanUnlockedFromPurchases = false;
      if (cleanUserId !== 'guest') {
        try {
          const purchasesSnap = await db.collection('purchases').where('userId', '==', cleanUserId).get();
          if (!purchasesSnap.empty) {
            for (const docSnap of purchasesSnap.docs) {
              const p = docSnap.data();
              const status = (p.status || '').toLowerCase();
              const isPaid = status === 'completed' || status === 'success' || status === 'captured' || status === 'paid' || p.paymentId === 'free' || !p.status;
              if (isPaid && (p.itemType === 'plan' || !!p.planId || (p.itemName && p.itemName.toLowerCase().includes('mission vikram')))) {
                let pExp = p.expiresAt ? new Date(p.expiresAt) : null;
                if (!pExp && (p.purchasedAt || p.createdAt)) {
                  const dur = typeof p.durationMonths === 'number' ? p.durationMonths : 3;
                  pExp = new Date(p.purchasedAt || p.createdAt);
                  pExp.setMonth(pExp.getMonth() + dur);
                }
                if (pExp && pExp > new Date()) {
                  isPlanUnlockedFromPurchases = true;
                  break;
                }
              }
            }
          }
        } catch (checkErr) {
          console.warn('[verify-payment] Warning checking purchases for plan:', checkErr.message);
        }
      }

      let alreadyRegistered = false;

      await db.runTransaction(async (transaction) => {
        const purchaseSnap = await transaction.get(purchaseRef);
        if (purchaseSnap.exists) {
          alreadyRegistered = true;
          return;
        }

        let userSnap = null;
        if (userRef) {
          userSnap = await transaction.get(userRef);
          if (userSnap.exists) {
            const uData = userSnap.data() || {};
            const regs = Array.isArray(uData.registeredEvents) ? uData.registeredEvents : [];
            if (regs.includes(reqEventId)) {
              alreadyRegistered = true;
              return;
            }
          }
        }
        
        const eventSnap = await transaction.get(eventRef);
        if (!eventSnap.exists) throw new Error('Event not found');

        const eventData = eventSnap.data() || {};
        const pricing = eventData.pricing || {};
        const cost = typeof pricing?.cost === 'number' ? pricing.cost : (Number(pricing?.cost) || 0);

        /* Check if user has active plan benefits unlocking this session */
        const userData = userSnap && userSnap.exists ? userSnap.data() : {};
        let isUserDocPlanActive = false;
        if (userData.activePlanDetails?.expiresAt) {
          isUserDocPlanActive = new Date(userData.activePlanDetails.expiresAt) > new Date();
        }
        const isPlanUnlocked = isUserDocPlanActive || isPlanUnlockedFromPurchases;
        
        if (cost > 0 && !isPlanUnlocked) {
          throw new Error('Event is not free');
        }
        
        const currentSeatsSold = Number(pricing.seatsSold ?? eventData.seatsSold ?? 0);
        const capacity = Number(pricing.capacity ?? eventData.capacity ?? 0);
        if (capacity > 0 && currentSeatsSold >= capacity) {
          throw new Error('Event is sold out');
        }

        const rawName =
          req.body?.name ||
          req.body?.customer?.name ||
          userData.name ||
          userData.displayName ||
          authUser?.displayName ||
          '';
        const candidateEmail =
          req.body?.email ||
          req.body?.customer?.email ||
          userData.email ||
          authUser?.email ||
          '';
        const customerName = isValidName(rawName)
          ? rawName.trim()
          : (authUser?.displayName || (candidateEmail ? deriveNameFromEmail(candidateEmail) : ''));
        const customerEmail = candidateEmail;
        const customerContact =
          req.body?.contact ||
          req.body?.phone ||
          req.body?.customer?.contact ||
          req.body?.customer?.phone ||
          userData.phone ||
          userData.contact ||
          authUser?.phoneNumber ||
          '';

        const customer = {
          name: customerName,
          email: customerEmail,
          contact: customerContact,
          phone: customerContact,
          userId: cleanUserId
        };

        const newPurchase = {
          id: purchaseDocId,
          orderId: purchaseDocId,
          paymentId: isPlanUnlocked ? 'plan_unlocked' : 'free',
          userId: cleanUserId,
          userName: customerName,
          userEmail: customerEmail,
          userPhone: customerContact,
          customer: customer,
          itemType: 'event',
          planId: null,
          trackId: null,
          eventId: reqEventId,
          itemName: eventData.publicMetadata?.title || eventData.title || 'Event Registration',
          financials: {
            amountPaid: 0,
            currency: pricing?.currency || 'INR'
          },
          status: 'completed',
          purchasedAt: new Date().toISOString()
        };
        
        transaction.set(purchaseRef, newPurchase);
        transaction.update(eventRef, {
          'pricing.seatsSold': FieldValue.increment(1),
          'seatsSold': FieldValue.increment(1),
          updatedAt: new Date().toISOString()
        });

        if (userRef) {
          const userUpdate = {
            registeredEvents: FieldValue.arrayUnion(reqEventId),
            updatedAt: new Date().toISOString()
          };
          if (customerName && (!userData.name || !userData.displayName)) {
            userUpdate.name = customerName;
            userUpdate.displayName = customerName;
          }
          if (customerEmail && !userData.email) {
            userUpdate.email = customerEmail;
          }
          if (customerContact && !userData.phone) {
            userUpdate.phone = customerContact;
          }
          if (!userData.createdAt) {
            userUpdate.createdAt = new Date().toISOString();
          }
          transaction.set(userRef, userUpdate, { merge: true });
        }
      });
      
      if (alreadyRegistered) {
        return res.status(200).json({
          success: true,
          message: 'Already registered',
          alreadyRegistered: true,
          eventId: reqEventId
        });
      }

      return res.status(200).json({ success: true, message: 'Registration successful' });
    }

    /* 2. Validate Paid Order Fields & Verify HMAC Signature */
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ error: 'Missing required Razorpay payment credentials' });
    }

    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf-8');
    const receivedBuf = Buffer.from(razorpay_signature, 'utf-8');
    if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    /* 3. Fetch payment and order details from Razorpay */
    const payment = await razorpay.payments.fetch(razorpay_payment_id);
    const order = await razorpay.orders.fetch(razorpay_order_id);

    /* Verify payment was captured */
    if (payment.status !== 'captured' && payment.status !== 'authorized') {
      return res.status(400).json({ error: `Payment not completed (status: ${payment.status})` });
    }
    
    const orderNotes = order.notes || {};
    const normalizedPlanId = normalizePlanId(orderNotes.planId || reqPlanId);
    const eventId = orderNotes.eventId || reqEventId;
    const resolvedUserId = effectiveUserId || orderNotes.userId || reqUserId || payment.notes?.userId || '';
    if (resolvedUserId && resolvedUserId !== 'unknown') {
      cleanUserId = resolvedUserId;
    }

    if (!authUser && cleanUserId && cleanUserId !== 'guest' && cleanUserId !== 'unknown') {
      try {
        if (auth && typeof auth.getUser === 'function') {
          authUser = await auth.getUser(cleanUserId);
        }
      } catch (authErr) {
        /* Fallback gracefully */
      }
    }
    const itemType = orderNotes.itemType || (normalizedPlanId ? 'plan' : 'event');

    /* 4. Handle Plan Orders (Mission Vikram Plans) */
    if (itemType === 'plan' || normalizedPlanId) {
      if (!normalizedPlanId) {
        return res.status(400).json({ error: 'Plan ID not found in order notes or request' });
      }

      const planName = PLAN_NAMES[normalizedPlanId] || `Mission Vikram: ${normalizedPlanId}`;
      const purchaseDocId = razorpay_order_id;
      const purchaseRef = db.collection('purchases').doc(purchaseDocId);
      const planRef = db.collection('plans').doc(normalizedPlanId);
      const enrollmentRef = planRef.collection('enrollments').doc(purchaseDocId);
      const userRef = cleanUserId !== 'guest' ? db.collection('users').doc(cleanUserId) : null;

      /* Track identifier for entitlements: 'learners' • 'innovators' • 'builder' */
      const trackId = normalizedPlanId.includes('learners')
        ? 'learners'
        : (normalizedPlanId.includes('innovators') ? 'innovators' : 'builder');

      let alreadyCompleted = false;

      await db.runTransaction(async (transaction) => {
        const purchaseSnap = await transaction.get(purchaseRef);
        /* Idempotent check: if already processed, do not double-increment */
        if (purchaseSnap.exists) {
          alreadyCompleted = true;
          return;
        }

        /* Firestore transaction read before write */
        const planSnap = await transaction.get(planRef);
        let userSnap = null;
        if (userRef) {
          userSnap = await transaction.get(userRef);
        }

        const planData = planSnap.exists ? planSnap.data() : {};
        const durationMonths = typeof planData.durationMonths === 'number'
          ? planData.durationMonths
          : (trackId === 'learners' ? 3 : (trackId === 'innovators' ? 6 : 12));

        const enrolledAt = new Date();
        const expiresAt = new Date(enrolledAt);
        expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

        const authoritativeCost = Number(orderNotes.authoritativeCost) || (payment.amount / 100);
        const userData = userSnap && userSnap.exists ? userSnap.data() : {};
        const rawName =
          orderNotes.studentName ||
          orderNotes.name ||
          payment.notes?.studentName ||
          payment.notes?.name ||
          req.body?.name ||
          req.body?.customer?.name ||
          userData.name ||
          userData.displayName ||
          authUser?.displayName ||
          '';
        const candidateEmail =
          payment.email ||
          orderNotes.email ||
          req.body?.email ||
          req.body?.customer?.email ||
          userData.email ||
          authUser?.email ||
          '';
        const customerName = isValidName(rawName)
          ? rawName.trim()
          : (authUser?.displayName || (candidateEmail ? deriveNameFromEmail(candidateEmail) : ''));
        const customerEmail = candidateEmail;
        const customerContact =
          payment.contact ||
          orderNotes.contact ||
          orderNotes.phone ||
          req.body?.phone ||
          req.body?.contact ||
          req.body?.customer?.contact ||
          req.body?.customer?.phone ||
          userData.phone ||
          userData.contact ||
          authUser?.phoneNumber ||
          '';

        const customer = {
          name: customerName,
          email: customerEmail,
          contact: customerContact,
          phone: customerContact,
          userId: cleanUserId
        };

        const newPurchase = {
          id: purchaseDocId,
          orderId: purchaseDocId,
          paymentId: razorpay_payment_id,
          userId: cleanUserId,
          userName: customerName,
          userEmail: customerEmail,
          userPhone: customerContact,
          customer: customer,
          itemType: 'plan',
          planId: normalizedPlanId,
          trackId: trackId,
          eventId: null,
          itemName: planName,
          financials: {
            amountPaid: authoritativeCost,
            currency: payment.currency || 'INR'
          },
          status: 'completed',
          purchasedAt: enrolledAt.toISOString()
        };

        transaction.set(purchaseRef, newPurchase);

        /* Record member in plan enrollments subcollection */
        transaction.set(enrollmentRef, {
          orderId: purchaseDocId,
          paymentId: razorpay_payment_id,
          userId: cleanUserId,
          userName: customerName,
          userEmail: customerEmail,
          userPhone: customerContact,
          customer: customer,
          planId: normalizedPlanId,
          trackId: trackId,
          amount: authoritativeCost,
          currency: payment.currency || 'INR',
          studentName: customerName,
          email: customerEmail,
          phone: customerContact,
          enrolledAt: enrolledAt.toISOString(),
          expiresAt: expiresAt.toISOString(),
          durationMonths: durationMonths,
          status: 'completed'
        });

        /* Atomically increment early-bird / total members counter and guard early-bird active flag */
        const currentEnrolled = Number(planData.pricing?.membersEnrolled ?? planData.membersEnrolled ?? 0);
        const earlyBirdLimit = Number(planData.pricing?.earlyBirdLimit ?? 10);
        const isEarlyBirdActive = (currentEnrolled + 1) < earlyBirdLimit;

        if (planSnap.exists) {
          transaction.update(planRef, {
            'pricing.membersEnrolled': FieldValue.increment(1),
            'pricing.isEarlyBirdActive': isEarlyBirdActive,
            updatedAt: enrolledAt.toISOString()
          });
        }

        /* Atomically update user record users/{cleanUserId} with purchasedPlans array, activePlanDetails, and identity */
        if (userRef) {
          const userUpdate = {
            purchasedPlans: FieldValue.arrayUnion(normalizedPlanId, trackId),
            activePlanDetails: {
              planId: normalizedPlanId,
              trackId: trackId,
              enrolledAt: enrolledAt.toISOString(),
              expiresAt: expiresAt.toISOString(),
              durationMonths: durationMonths
            },
            updatedAt: enrolledAt.toISOString()
          };
          if (customerName && (!userData.name || !userData.displayName)) {
            userUpdate.name = customerName;
            userUpdate.displayName = customerName;
          }
          if (customerEmail && !userData.email) {
            userUpdate.email = customerEmail;
          }
          if (customerContact && !userData.phone) {
            userUpdate.phone = customerContact;
          }
          if (!userData.createdAt) {
            userUpdate.createdAt = enrolledAt.toISOString();
          }
          transaction.set(userRef, userUpdate, { merge: true });
        }
      });

      if (alreadyCompleted) {
        return res.status(200).json({
          success: true,
          message: 'Already registered',
          alreadyProcessed: true,
          planId: normalizedPlanId,
          trackId: trackId
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Plan payment verified and purchase recorded successfully',
        planId: normalizedPlanId,
        trackId: trackId
      });
    }

    /* 5. Handle Event Orders */
    if (!eventId) {
      return res.status(400).json({ error: 'Event ID not found in order notes or request' });
    }

    const purchaseDocId = razorpay_order_id;
    const purchaseRef = db.collection('purchases').doc(purchaseDocId);
    const eventRef = db.collection('events').doc(eventId);
    const userRef = cleanUserId !== 'guest' ? db.collection('users').doc(cleanUserId) : null;
    
    let alreadyCompleted = false;

    await db.runTransaction(async (transaction) => {
      const purchaseSnap = await transaction.get(purchaseRef);
      /* Idempotent check */
      if (purchaseSnap.exists) {
        alreadyCompleted = true;
        return; 
      }
      
      const eventSnap = await transaction.get(eventRef);
      if (!eventSnap.exists) {
        throw new Error('Event not found');
      }

      let userSnap = null;
      if (userRef) {
        userSnap = await transaction.get(userRef);
      }
      
      const eventData = eventSnap.data() || {};
      const pricing = eventData.pricing || {};
      const currentSeatsSold = Number(pricing.seatsSold ?? eventData.seatsSold ?? 0);
      const capacity = Number(pricing.capacity ?? eventData.capacity ?? 0);
      
      if (capacity > 0 && currentSeatsSold >= capacity) {
        throw new Error('Event is sold out');
      }

      const userData = userSnap && userSnap.exists ? userSnap.data() : {};
      const rawName =
        orderNotes.studentName ||
        orderNotes.name ||
        payment.notes?.studentName ||
        payment.notes?.name ||
        req.body?.name ||
        req.body?.customer?.name ||
        userData.name ||
        userData.displayName ||
        authUser?.displayName ||
        '';
      const candidateEmail =
        payment.email ||
        orderNotes.email ||
        req.body?.email ||
        req.body?.customer?.email ||
        userData.email ||
        authUser?.email ||
        '';
      const customerName = isValidName(rawName)
        ? rawName.trim()
        : (authUser?.displayName || (candidateEmail ? deriveNameFromEmail(candidateEmail) : ''));
      const customerEmail = candidateEmail;
      const customerContact =
        payment.contact ||
        orderNotes.contact ||
        orderNotes.phone ||
        req.body?.phone ||
        req.body?.contact ||
        req.body?.customer?.contact ||
        req.body?.customer?.phone ||
        userData.phone ||
        userData.contact ||
        authUser?.phoneNumber ||
        '';

      const customer = {
        name: customerName,
        email: customerEmail,
        contact: customerContact,
        phone: customerContact,
        userId: cleanUserId
      };
      
      const newPurchase = {
        id: purchaseDocId,
        orderId: purchaseDocId,
        paymentId: razorpay_payment_id,
        userId: cleanUserId,
        userName: customerName,
        userEmail: customerEmail,
        userPhone: customerContact,
        customer: customer,
        eventId: eventId,
        itemType: 'event',
        planId: null,
        trackId: null,
        itemName: eventData.publicMetadata?.title || eventData.title || 'Event Registration',
        financials: {
          amountPaid: payment.amount / 100, /* converted back from paise */
          currency: payment.currency || 'INR'
        },
        status: 'completed',
        purchasedAt: new Date().toISOString()
      };
      
      transaction.set(purchaseRef, newPurchase);
      transaction.update(eventRef, {
        'pricing.seatsSold': FieldValue.increment(1),
        'seatsSold': FieldValue.increment(1),
        updatedAt: new Date().toISOString()
      });

      if (userRef) {
        const userUpdate = {
          registeredEvents: FieldValue.arrayUnion(eventId),
          updatedAt: new Date().toISOString()
        };
        if (customerName && (!userData.name || !userData.displayName)) {
          userUpdate.name = customerName;
          userUpdate.displayName = customerName;
        }
        if (customerEmail && !userData.email) {
          userUpdate.email = customerEmail;
        }
        if (customerContact && !userData.phone) {
          userUpdate.phone = customerContact;
        }
        if (!userData.createdAt) {
          userUpdate.createdAt = new Date().toISOString();
        }
        transaction.set(userRef, userUpdate, { merge: true });
      }
    });

    if (alreadyCompleted) {
      return res.status(200).json({
        success: true,
        message: 'Already registered',
        alreadyProcessed: true,
        eventId
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      eventId
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    return res.status(500).json({ error: error.message });
  }
};
