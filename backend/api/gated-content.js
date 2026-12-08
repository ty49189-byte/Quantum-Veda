const { db, auth, isInitialized } = require('../lib/firebase');
const { checkRateLimit } = require('../lib/rate-limiter');

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, GET, POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  // Rate Limiting: 25 requests per minute
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 25, keyPrefix: 'gated-content' })) {
    return;
  }

  try {
    if (!isInitialized() || !db || !auth) {
      return res.status(503).json({
        error: 'Database service is temporarily unavailable. Please try again shortly.'
      });
    }

    const eventId = (req.body && req.body.eventId) || (req.query && req.query.eventId);
    if (!eventId) return res.status(400).json({ error: 'Missing eventId' });

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const idToken = authHeader.split('Bearer ')[1];
    let decodedToken;
    try {
      decodedToken = await auth.verifyIdToken(idToken);
    } catch (err) {
      return res.status(401).json({ error: 'Unauthorized: Invalid token' });
    }

    const userId = decodedToken.uid;

    // 1. Dual-Source Entitlement Authorization: Registration strictly required
    let isAuthorized = false;

    // Check Source A: Real-time user profile claims (users/{uid}.registeredEvents)
    try {
      const userRef = db.collection('users').doc(userId);
      const userSnap = await userRef.get();
      if (userSnap.exists) {
        const userData = userSnap.data() || {};
        const registeredEvents = Array.isArray(userData.registeredEvents) ? userData.registeredEvents : [];

        // Direct registration grant in user profile
        if (registeredEvents.includes(eventId)) {
          isAuthorized = true;
        }
      }
    } catch (profileErr) {
      console.warn('[gated-content] Warning reading user profile claims:', profileErr.message);
    }

    // Check Source B: Purchases collection (query by userId only to avoid composite index requirement)
    // User must have a verified purchase/registration document for this specific eventId
    if (!isAuthorized) {
      try {
        const purchasesRef = db.collection('purchases');
        const snapshot = await purchasesRef
          .where('userId', '==', userId)
          .get();

        if (!snapshot.empty) {
          for (const docSnap of snapshot.docs) {
            const p = docSnap.data();
            const status = (p.status || '').toLowerCase();
            const isPaid =
              status === 'completed' ||
              status === 'success' ||
              status === 'captured' ||
              status === 'paid' ||
              p.paymentId === 'free' ||
              p.paymentId === 'plan_unlocked' ||
              !p.status;

            // Direct event match only — having an active plan without registering for this event does NOT grant access
            if (isPaid && p.eventId === eventId) {
              isAuthorized = true;
              break;
            }
          }
        }
      } catch (purchasesErr) {
        console.warn('[gated-content] Warning checking purchases ledger:', purchasesErr.message);
      }
    }

    if (!isAuthorized) {
      return res.status(403).json({
        error: 'Access denied: Please register for this session to access the meeting link and materials.'
      });
    }

    // 2. Fetch the private gated content from /events_private/{eventId}
    let gatedContent = null;
    try {
      const privateRef = db.collection('events_private').doc(eventId);
      const privateSnap = await privateRef.get();
      
      if (privateSnap.exists) {
        const privateData = privateSnap.data();
        gatedContent = privateData.gatedContent || {
          meetingUrl: privateData.meetingUrl || '',
          meetingNoteFallback: privateData.meetingNoteFallback,
          meetingNote: privateData.meetingNote,
          communityUrl: privateData.communityUrl || '',
          communityNoteFallback: privateData.communityNoteFallback,
          communityNote: privateData.communityNote,
          recordingUrl: privateData.recordingUrl || '',
          recordingNoteFallback: privateData.recordingNoteFallback,
          recordingNote: privateData.recordingNote,
          resources: privateData.resources || [],
          resourcesNoteFallback: privateData.resourcesNoteFallback,
          resourcesNote: privateData.resourcesNote,
        };
      }
    } catch (privErr) {
      console.warn('[gated-content] Warning reading events_private:', privErr.message);
    }

    // Fallback: check /events/{eventId}
    if (!gatedContent) {
      try {
        const eventRef = db.collection('events').doc(eventId);
        const eventSnap = await eventRef.get();
        if (eventSnap.exists) {
          const eventData = eventSnap.data();
          gatedContent = eventData.gatedContent || null;
        }
      } catch (eventErr) {
        console.warn('[gated-content] Warning reading events collection:', eventErr.message);
      }
    }

    // Guaranteed Default Content for Verified Attendees
    if (!gatedContent) {
      gatedContent = {
        meetingUrl: '',
        meetingNote: 'Google Meet link will unlock here before session start. Your access is guaranteed.',
        communityUrl: '',
        communityNote: 'Connect directly with the attendee support desk for live access.',
        resources: []
      };
    }

    return res.status(200).json({
      success: true,
      gatedContent
    });

  } catch (error) {
    console.error('[gated-content] Unexpected error:', error);
    return res.status(500).json({ error: error.message || 'Internal server error' });
  }
};
