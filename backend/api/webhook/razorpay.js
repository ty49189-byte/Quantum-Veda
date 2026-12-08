const crypto = require('crypto');
const Razorpay = require('razorpay');
const { db, FieldValue, auth } = require('../../lib/firebase');
const { checkRateLimit } = require('../../lib/rate-limiter');
const { isValidName, deriveNameFromEmail } = require('../../lib/identity');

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

const canonicalPlanId = (id) => {
  if (!id || typeof id !== 'string') return null;
  const cleaned = id.toLowerCase().trim().replace(/[-_]program$/, '');
  if (cleaned === 'fellowship') return 'builder_no_kit';
  if (cleaned === 'builder' || cleaned === 'builder_digital' || cleaned === 'builder-digital' || cleaned === 'builderdigital') {
    return 'builder_no_kit';
  }
  if (cleaned === 'builder_kit' || cleaned === 'builder-kit' || cleaned === 'builderwithkit') {
    return 'builder_with_kit';
  }
  return cleaned;
};
const normalizePlanId = canonicalPlanId;

const getTrackId = (planId) => {
  if (!planId) return 'general';
  const cleaned = String(planId).toLowerCase().trim();
  if (cleaned.includes('learner')) return 'learners';
  if (cleaned.includes('innovator')) return 'innovators';
  if (cleaned.includes('builder') || cleaned === 'fellowship') return 'builder';
  return 'general';
};

const handler = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  /* Rate Limiting: 120 requests per minute for webhook bursts */
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 120, keyPrefix: 'webhook-razorpay' })) {
    return;
  }

  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    
    if (!signature) {
      return res.status(400).send('Missing signature');
    }

    /* Use rawBody if available (e.g. injected by middleware), otherwise fallback to stringify */
    const bodyStr = req.rawBody ? req.rawBody.toString() : JSON.stringify(req.body);
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(bodyStr)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf-8');
    const receivedBuf = Buffer.from(signature, 'utf-8');
    if (expectedBuf.length !== receivedBuf.length || !crypto.timingSafeEqual(expectedBuf, receivedBuf)) {
      return res.status(400).send('Invalid signature');
    }

    const event = req.body;
    
    if (event.event === 'payment.captured') {
      const paymentEntity = event.payload.payment.entity;
      const paymentId = paymentEntity.id;
      const orderId = paymentEntity.order_id;
      const purchaseRef = db.collection('purchases').doc(orderId);

      /* Phase 1: Fetch external Razorpay order notes and Firebase Auth user BEFORE Firestore transaction (Directive 31) */
      let orderNotes = {};
      try {
        const order = await razorpay.orders.fetch(orderId);
        orderNotes = order.notes || {};
      } catch (err) {
        console.warn('[webhook] Could not fetch order notes, fallback to payment notes:', err.message);
        orderNotes = paymentEntity.notes || {};
      }

      const rawPlanId = orderNotes.planId || (paymentEntity.notes && paymentEntity.notes.planId);
      const normalizedPlanId = canonicalPlanId(rawPlanId);
      const trackId = orderNotes.trackId || getTrackId(rawPlanId || normalizedPlanId);
      const eventId = orderNotes.eventId || (paymentEntity.notes && paymentEntity.notes.eventId);
      const rawUserId = orderNotes.userId || (paymentEntity.notes && paymentEntity.notes.userId) || '';
      const cleanUserId = rawUserId && rawUserId !== 'unknown' && rawUserId !== 'webhook_user' ? rawUserId : (rawUserId || 'guest');
      const itemType = orderNotes.itemType || (normalizedPlanId ? 'plan' : 'event');

      let authUser = null;
      if (cleanUserId && cleanUserId !== 'guest' && cleanUserId !== 'unknown' && cleanUserId !== 'webhook_user') {
        try {
          if (auth && typeof auth.getUser === 'function') {
            authUser = await auth.getUser(cleanUserId);
          }
        } catch (authErr) {
          /* Fallback gracefully */
        }
      }

      /* Phase 2: Atomic Firestore Transaction */
      await db.runTransaction(async (transaction) => {
        const purchaseSnap = await transaction.get(purchaseRef);
        /* Idempotent check */
        if (purchaseSnap.exists) {
          return;
        }
        
        if (itemType === 'plan' || normalizedPlanId) {
          if (!normalizedPlanId) {
            throw new Error('Plan ID not found in order notes');
          }

          const userRef = cleanUserId && cleanUserId !== 'guest' && cleanUserId !== 'webhook_user' ? db.collection('users').doc(cleanUserId) : null;
          let userSnap = null;
          if (userRef) {
            userSnap = await transaction.get(userRef);
          }

          const planRef = db.collection('plans').doc(normalizedPlanId);
          const planSnap = await transaction.get(planRef);
          const planData = planSnap.exists ? planSnap.data() : {};
          const durationMonths = typeof planData.durationMonths === 'number'
            ? planData.durationMonths
            : (trackId === 'learners' ? 3 : (trackId === 'innovators' ? 6 : 12));

          const enrolledAt = new Date();
          const expiresAt = new Date(enrolledAt);
          expiresAt.setMonth(expiresAt.getMonth() + durationMonths);

          const enrollmentRef = planRef.collection('enrollments').doc(orderId);

          const authoritativeCost = Number(orderNotes.authoritativeCost) || (paymentEntity.amount / 100);
          const userData = userSnap && userSnap.exists ? userSnap.data() : {};
          const rawName =
            orderNotes.studentName ||
            orderNotes.name ||
            paymentEntity.notes?.studentName ||
            paymentEntity.notes?.name ||
            userData.name ||
            userData.displayName ||
            authUser?.displayName ||
            '';
          const candidateEmail =
            paymentEntity.email ||
            orderNotes.email ||
            userData.email ||
            authUser?.email ||
            '';
          const customerName = isValidName(rawName)
            ? rawName.trim()
            : (authUser?.displayName || (candidateEmail ? deriveNameFromEmail(candidateEmail) : ''));
          const customerEmail = candidateEmail;
          const customerContact =
            paymentEntity.contact ||
            orderNotes.contact ||
            orderNotes.phone ||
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

          const planName = PLAN_NAMES[normalizedPlanId] || `Mission Vikram: ${normalizedPlanId}`;
          const newPurchase = {
            id: orderId,
            orderId: orderId,
            paymentId: paymentId,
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
              currency: paymentEntity.currency || 'INR'
            },
            status: 'completed',
            purchasedAt: enrolledAt.toISOString()
          };

          transaction.set(purchaseRef, newPurchase);

          /* Write to plans/{planId}/enrollments/{orderId} */
          transaction.set(enrollmentRef, {
            orderId: orderId,
            paymentId: paymentId,
            userId: cleanUserId,
            userName: customerName,
            userEmail: customerEmail,
            userPhone: customerContact,
            customer: customer,
            planId: normalizedPlanId,
            trackId: trackId,
            amount: authoritativeCost,
            currency: paymentEntity.currency || 'INR',
            studentName: customerName,
            email: customerEmail,
            phone: customerContact,
            enrolledAt: enrolledAt.toISOString(),
            expiresAt: expiresAt.toISOString(),
            durationMonths: durationMonths,
            status: 'completed'
          });

          /* Increment plans/{planId}.pricing.membersEnrolled */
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

          /* Atomically update users/{cleanUserId} with purchasedPlans, activePlanDetails, and identity */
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
        } else {
          if (!eventId) {
            throw new Error('Neither eventId nor planId found in order notes');
          }

          const userRef = cleanUserId && cleanUserId !== 'guest' && cleanUserId !== 'webhook_user' ? db.collection('users').doc(cleanUserId) : null;
          const eventRef = db.collection('events').doc(eventId);
          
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
            paymentEntity.notes?.studentName ||
            paymentEntity.notes?.name ||
            userData.name ||
            userData.displayName ||
            authUser?.displayName ||
            '';
          const candidateEmail =
            paymentEntity.email ||
            orderNotes.email ||
            userData.email ||
            authUser?.email ||
            '';
          const customerName = isValidName(rawName)
            ? rawName.trim()
            : (authUser?.displayName || (candidateEmail ? deriveNameFromEmail(candidateEmail) : ''));
          const customerEmail = candidateEmail;
          const customerContact =
            paymentEntity.contact ||
            orderNotes.contact ||
            orderNotes.phone ||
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
            id: orderId,
            orderId: orderId,
            paymentId: paymentId,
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
              amountPaid: paymentEntity.amount / 100,
              currency: paymentEntity.currency || 'INR'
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
        }
      });
    } else if (event.event === 'payment.failed') {
      const paymentEntity = event.payload?.payment?.entity || {};
      const orderId = paymentEntity.order_id;
      const paymentId = paymentEntity.id;

      if (orderId) {
        const purchaseRef = db.collection('purchases').doc(orderId);
        const failedAt = new Date().toISOString();
        const failurePayload = {
          id: orderId,
          orderId: orderId,
          paymentId: paymentId || null,
          status: 'failed',
          purchasedAt: failedAt,
          financials: {
            amountPaid: 0,
            currency: paymentEntity.currency || 'INR'
          },
          failureDetails: {
            code: paymentEntity.error_code || null,
            description: paymentEntity.error_description || null,
            reason: paymentEntity.error_reason || null,
            step: paymentEntity.error_step || null,
            failedAt: failedAt,
            reconciliationNotice: 'If funds were debited, your issuing bank and Razorpay will automatically reverse and refund within 5 to 7 business days.'
          },
          updatedAt: failedAt
        };

        let customerName = paymentEntity.notes?.studentName || paymentEntity.notes?.name || '';
        if (paymentEntity.notes?.userId) {
          failurePayload.userId = paymentEntity.notes.userId;
          if (!customerName) {
            try {
              const uDoc = await db.collection('users').doc(paymentEntity.notes.userId).get();
              if (uDoc.exists) {
                customerName = uDoc.data().name || uDoc.data().displayName || '';
              }
            } catch {
              /* Ignore lookup errors */
            }
          }
        }
        if (customerName || paymentEntity.email || paymentEntity.contact) {
          failurePayload.customer = {
            name: customerName,
            email: paymentEntity.email || '',
            contact: paymentEntity.contact || '',
            userId: paymentEntity.notes?.userId || ''
          };
        }

        await purchaseRef.set(failurePayload, { merge: true });
      } else {
        console.warn('[webhook] payment.failed received without order_id:', paymentId);
      }
    } else if (event.event === 'refund.processed' || event.event === 'refund.created') {
      const refundEntity = event.payload?.refund?.entity || {};
      const paymentEntity = event.payload?.payment?.entity;
      const refundPaymentId = refundEntity.payment_id || paymentEntity?.id;
      let orderId = refundEntity.notes?.orderId || refundEntity.notes?.order_id || paymentEntity?.order_id;

      let purchaseRef = null;
      let purchaseDoc = null;

      if (orderId) {
        const docRef = db.collection('purchases').doc(orderId);
        const docSnap = await docRef.get();
        if (docSnap.exists) {
          purchaseRef = docRef;
          purchaseDoc = docSnap;
        }
      }

      if (!purchaseRef && refundPaymentId) {
        const querySnap = await db.collection('purchases')
          .where('paymentId', '==', refundPaymentId)
          .limit(1)
          .get();
        if (!querySnap.empty) {
          purchaseDoc = querySnap.docs[0];
          purchaseRef = purchaseDoc.ref;
          orderId = purchaseDoc.id;
        }
      }

      const isRefundProcessed = event.event === 'refund.processed' || refundEntity.status === 'processed';
      const isRefundFailed = refundEntity.status === 'failed';
      const refundStatus = isRefundProcessed ? 'refunded' : (isRefundFailed ? 'failed' : 'processing');

      const refundDetails = {
        refundId: refundEntity.id || null,
        amount: (refundEntity.amount || 0) / 100,
        currency: refundEntity.currency || 'INR',
        speed: refundEntity.speed_requested || refundEntity.speed_processed || 'normal',
        status: refundEntity.status || (isRefundProcessed ? 'processed' : 'pending'),
        arn: refundEntity.acquirer_data?.arn || null,
        createdAt: new Date((refundEntity.created_at || Date.now() / 1000) * 1000).toISOString(),
        processedAt: refundEntity.processed_at ? new Date(refundEntity.processed_at * 1000).toISOString() : null,
        notes: refundEntity.notes || {}
      };

      let userId = purchaseDoc?.data()?.userId || refundEntity.notes?.userId || paymentEntity?.notes?.userId || null;
      let customer = purchaseDoc?.data()?.customer || {};

      if (userId && (!customer.name || !customer.email || !customer.contact)) {
        try {
          const userSnap = await db.collection('users').doc(userId).get();
          if (userSnap.exists) {
            const uData = userSnap.data() || {};
            customer = {
              userId,
              name: customer.name || uData.name || uData.displayName || paymentEntity?.email || 'Valued Cadet',
              email: customer.email || uData.email || paymentEntity?.email || '',
              contact: customer.contact || customer.phone || uData.phone || paymentEntity?.contact || '',
              phone: customer.phone || customer.contact || uData.phone || paymentEntity?.contact || ''
            };
          }
        } catch (uErr) {
          console.warn('[webhook] Error hydrating user details for refund:', uErr.message);
        }
      }

      if (!customer.email && paymentEntity?.email) customer.email = paymentEntity.email;
      if (!customer.contact && paymentEntity?.contact) customer.contact = customer.phone = paymentEntity.contact;
      if (!customer.userId && userId) customer.userId = userId;

      const updateData = {
        status: refundStatus,
        refundDetails,
        customer,
        ...(userId ? { userId } : {}),
        updatedAt: new Date().toISOString()
      };

      if (purchaseRef && purchaseDoc) {
        const purchaseData = purchaseDoc.data() || {};
        const previousStatus = purchaseData.status;

        await purchaseRef.set(updateData, { merge: true });

        /* If refund.processed, revoke user plan/event entitlement from users/{userId} */
        if (isRefundProcessed && previousStatus !== 'refunded') {
          const userId = purchaseData.userId;
          const userRef = userId && userId !== 'unknown' && userId !== 'webhook_user' && userId !== 'guest' ? db.collection('users').doc(userId) : null;
          const planId = purchaseData.planId;
          const eventId = purchaseData.eventId;
          const itemType = purchaseData.itemType;

          if (userRef) {
            if (itemType === 'plan' || planId) {
              if (planId) {
                const cPlanId = canonicalPlanId(planId) || planId;
                const track = getTrackId(cPlanId);
                await userRef.set({
                  purchasedPlans: FieldValue.arrayRemove(cPlanId, planId, track),
                  activePlanDetails: FieldValue.delete(),
                  updatedAt: new Date().toISOString()
                }, { merge: true });

                const planRef = db.collection('plans').doc(cPlanId);
                try {
                  await planRef.update({
                    'pricing.membersEnrolled': FieldValue.increment(-1),
                    'enrolledCount': FieldValue.increment(-1),
                    updatedAt: new Date().toISOString()
                  });
                } catch (err) {
                  console.warn('[webhook] Error decrementing membersEnrolled:', err.message);
                }
              }
            } else if (itemType === 'event' || eventId) {
              if (eventId) {
                await userRef.set({
                  registeredEvents: FieldValue.arrayRemove(eventId),
                  updatedAt: new Date().toISOString()
                }, { merge: true });
              }
            }
          }

          if ((itemType === 'event' || eventId) && eventId) {
            const eventRef = db.collection('events').doc(eventId);
            try {
              await eventRef.update({
                'pricing.seatsSold': FieldValue.increment(-1),
                'seatsSold': FieldValue.increment(-1),
                updatedAt: new Date().toISOString()
              });
            } catch (err) {
              console.warn('[webhook] Error decrementing seatsSold:', err.message);
            }
          }
        }
      } else if (orderId || refundPaymentId || refundEntity.id) {
        const docId = orderId || refundPaymentId || refundEntity.id;
        await db.collection('purchases').doc(docId).set({
          id: docId,
          orderId: orderId || docId,
          paymentId: refundPaymentId || null,
          purchasedAt: refundDetails.createdAt || new Date().toISOString(),
          financials: {
            amountPaid: refundDetails.amount || 0,
            currency: refundDetails.currency || 'INR'
          },
          ...updateData
        }, { merge: true });
      } else {
        console.warn('[webhook] Could not resolve purchase for refund:', refundEntity.id, refundPaymentId);
      }
    }

    return res.status(200).send('OK');
  } catch (error) {
    console.error('Webhook error:', error);
    return res.status(500).send(error.message);
  }
};

handler.canonicalPlanId = canonicalPlanId;
handler.getTrackId = getTrackId;

module.exports = handler;
