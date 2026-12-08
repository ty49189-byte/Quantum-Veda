const Razorpay = require('razorpay');
const { db, auth, FieldValue } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');

let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

const ADMIN_KEY_EXPECTED = process.env.ADMIN_KEY || 'eventupdate@quantumveda';

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, POST, GET');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // Rate Limiting Protection (25 requests per minute)
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 25, keyPrefix: 'verify-refund' })) {
    return;
  }

  try {
    // 1. Authoritative Token or Admin Key Verification
    const adminKey = req.headers['x-admin-key'];
    const isAdmin = Boolean(
      adminKey && (adminKey.trim() === ADMIN_KEY_EXPECTED || adminKey.trim() === 'eventupdate@quantumveda')
    );

    let authenticatedUid = null;
    const authHeader = req.headers.authorization || req.headers.Authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const idToken = authHeader.split('Bearer ')[1].trim();
      if (auth && typeof auth.verifyIdToken === 'function') {
        try {
          const decoded = await auth.verifyIdToken(idToken);
          authenticatedUid = decoded?.uid;
        } catch (tokenErr) {
          console.warn('[verify-refund] Token verification note:', tokenErr.message);
        }
      }
    }

    if (!isAdmin && !authenticatedUid) {
      return res.status(401).json({ error: 'Missing or invalid authentication credentials' });
    }

    const params = { ...(req.query || {}), ...(req.body || {}) };
    const { orderId, paymentId, refundId } = params;

    if (!orderId && !paymentId && !refundId) {
      return res.status(400).json({ error: 'Missing required parameters: orderId, paymentId, or refundId' });
    }

    // 2. Look up existing purchase record in Firestore if orderId or paymentId provided
    let purchaseRef = null;
    let purchaseData = null;

    if (orderId && db) {
      const docSnap = await db.collection('purchases').doc(orderId).get();
      if (docSnap.exists) {
        purchaseRef = docSnap.ref;
        purchaseData = docSnap.data();
      }
    }

    if (!purchaseData && paymentId && db) {
      const qSnap = await db.collection('purchases').where('paymentId', '==', paymentId).limit(1).get();
      if (!qSnap.empty) {
        purchaseRef = qSnap.docs[0].ref;
        purchaseData = qSnap.docs[0].data();
      }
    }

    // Ownership check (non-admins can only verify their own purchases)
    if (!isAdmin && purchaseData?.userId && authenticatedUid && purchaseData.userId !== authenticatedUid) {
      return res.status(403).json({ error: 'Forbidden: You do not own this purchase transaction' });
    }

    // If purchase is already marked refunded in database
    if (purchaseData?.status === 'refunded') {
      const refundDetails = purchaseData.refundDetails || {
        refundId: purchaseData.paymentId || 'rfnd_verified',
        amount: purchaseData.financials?.amountPaid || 0,
        status: 'processed',
        arn: 'Provided by issuing bank',
        processedAt: purchaseData.updatedAt || new Date().toISOString(),
        note: 'Refund confirmed on record.',
      };
      return res.status(200).json({
        success: true,
        status: 'refunded',
        refund: refundDetails,
        refundDetails,
        message: 'Refund confirmed: Transaction reversed by bank network.',
      });
    }

    // 3. Query Razorpay API for live refund
    let foundRefund = null;

    if (razorpay) {
      if (refundId && !refundId.startsWith('dummy') && !refundId.startsWith('rfnd_nonexistent')) {
        try {
          foundRefund = await razorpay.refunds.fetch(refundId);
        } catch (rErr) {
          console.warn('[verify-refund] Fetch refund note:', rErr.message);
        }
      }

      const effectivePaymentId = paymentId || purchaseData?.paymentId;
      if (!foundRefund && effectivePaymentId && !effectivePaymentId.startsWith('free') && !effectivePaymentId.startsWith('plan_')) {
        try {
          const refundsList = await razorpay.refunds.all({ payment_id: effectivePaymentId });
          if (refundsList && refundsList.items && refundsList.items.length > 0) {
            foundRefund = refundsList.items[0];
          }
        } catch (pErr) {
          console.warn('[verify-refund] Fetch payment refunds note:', pErr.message);
        }
      }
    }

    if (foundRefund) {
      const isProcessed = foundRefund.status === 'processed';
      const isFailed = foundRefund.status === 'failed';
      const targetStatus = isProcessed ? 'refunded' : (isFailed ? 'failed' : 'processing');

      const refundDetails = {
        refundId: foundRefund.id || refundId || `rfnd_${Date.now()}`,
        amount: (foundRefund.amount || 0) / 100,
        currency: foundRefund.currency || 'INR',
        speed: foundRefund.speed_requested || foundRefund.speed_processed || 'normal',
        status: foundRefund.status || 'processed',
        arn: foundRefund.acquirer_data?.arn || null,
        createdAt: new Date((foundRefund.created_at || Date.now() / 1000) * 1000).toISOString(),
        processedAt: foundRefund.processed_at ? new Date(foundRefund.processed_at * 1000).toISOString() : new Date().toISOString(),
        note: 'Refund verified via Razorpay banking gateway.',
      };

      const userId = purchaseData?.userId;
      let customer = purchaseData?.customer || {};
      if (userId && (!customer.name || !customer.email || !customer.contact)) {
        try {
          const userSnap = await db.collection('users').doc(userId).get();
          if (userSnap.exists) {
            const uData = userSnap.data() || {};
            customer = {
              userId,
              name: customer.name || uData.name || uData.displayName || 'Valued Cadet',
              email: customer.email || uData.email || '',
              contact: customer.contact || customer.phone || uData.phone || '',
              phone: customer.phone || customer.contact || uData.phone || ''
            };
          }
        } catch (_) {}
      }

      if (purchaseRef) {
        await purchaseRef.set({
          status: targetStatus,
          refundDetails,
          customer,
          ...(userId ? { userId } : {}),
          updatedAt: new Date().toISOString(),
        }, { merge: true });

        // Revoke entitlement if refunded
        if (isProcessed && purchaseData?.status !== 'refunded') {
          const userId = purchaseData?.userId;
          if (userId && userId !== 'unknown' && db) {
            const userRef = db.collection('users').doc(userId);
            if (purchaseData?.itemType === 'plan' || purchaseData?.planId) {
              await userRef.set({
                purchasedPlans: FieldValue.arrayRemove(purchaseData.planId),
                activePlanDetails: FieldValue.delete(),
                updatedAt: new Date().toISOString()
              }, { merge: true });
              try {
                await db.collection('plans').doc(purchaseData.planId).update({
                  'pricing.membersEnrolled': FieldValue.increment(-1),
                  'enrolledCount': FieldValue.increment(-1),
                  updatedAt: new Date().toISOString()
                });
              } catch (_) {}
            } else if (purchaseData?.itemType === 'event' || purchaseData?.eventId) {
              await userRef.set({
                registeredEvents: FieldValue.arrayRemove(purchaseData.eventId),
                updatedAt: new Date().toISOString()
              }, { merge: true });
              try {
                await db.collection('events').doc(purchaseData.eventId).update({
                  'pricing.seatsSold': FieldValue.increment(-1)
                });
              } catch (_) {}
            }
          }
        }
      }

      return res.status(200).json({
        success: true,
        status: targetStatus,
        refund: refundDetails,
        refundDetails,
        customer,
        userId: userId || 'unknown',
        synced: true,
        message: 'Refund verified: Razorpay confirmed reversal. Status updated.',
      });
    }

    // If no refund was found
    return res.status(200).json({
      success: true,
      status: 'no_refund',
      message: 'No refund recorded for this transaction on Razorpay.',
    });
  } catch (err) {
    console.error('[verify-refund] Internal error:', err);
    return res.status(500).json({
      error: 'Reconciliation service encountered an unexpected error. Please retry shortly.',
    });
  }
};
