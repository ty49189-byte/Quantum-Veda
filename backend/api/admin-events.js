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

function generateSlug(title) {
  const titleSlug = (title || 'event')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const timestamp = Date.now();
  return `evt_${titleSlug}_${timestamp}`;
}

function extractGatedContent(raw = {}) {
  const gated = raw.gatedContent || raw;
  return {
    meetingUrl: gated.meetingUrl || '',
    meetingNoteFallback: gated.meetingNoteFallback !== undefined ? Boolean(gated.meetingNoteFallback) : true,
    meetingNote: gated.meetingNote || 'Meeting link will be added here well before the event starts. You will have early access.',
    communityUrl: gated.communityUrl || '',
    communityNoteFallback: gated.communityNoteFallback !== undefined ? Boolean(gated.communityNoteFallback) : false,
    communityNote: gated.communityNote || 'Community access will be provided prior to the event.',
    recordingUrl: gated.recordingUrl || '',
    recordingNoteFallback: gated.recordingNoteFallback !== undefined ? Boolean(gated.recordingNoteFallback) : false,
    recordingNote: gated.recordingNote || 'Recording will be processed and available after the session concludes.',
    resources: Array.isArray(gated.resources)
      ? gated.resources.map((r) => ({ title: r.title || '', url: r.url || '' }))
      : [],
    resourcesNoteFallback: gated.resourcesNoteFallback !== undefined ? Boolean(gated.resourcesNoteFallback) : false,
    resourcesNote: gated.resourcesNote || 'Session slides and materials will be provided during the event.',
  };
}

function normalizeEvent(data = {}, id, gatedContent, purchasesCount = 0) {
  const rawTitle = data.publicMetadata?.title || data.title || 'Untitled Event';
  const rawSummary = data.publicMetadata?.summary || data.summary || '';
  const rawDate = data.publicMetadata?.date || data.date || '';
  const rawFormat = data.publicMetadata?.format || data.format || 'Live webinar';
  const rawSpeaker = data.publicMetadata?.speaker || data.speaker || '';
  const rawLocation = data.publicMetadata?.location || data.location || 'Online';
  const rawPoster = data.publicMetadata?.posterImage || data.posterImage || data.image || '';

  const cost = typeof data.pricing?.cost === 'number'
    ? data.pricing.cost
    : (typeof data.cost === 'number' ? data.cost : (Number(data.pricing?.cost ?? data.cost) || 0));

  const isFree = data.pricing?.isFree !== undefined
    ? Boolean(data.pricing.isFree)
    : (data.isFree !== undefined ? Boolean(data.isFree) : (cost === 0));

  const capacity = typeof data.pricing?.capacity === 'number'
    ? data.pricing.capacity
    : (typeof data.capacity === 'number' ? data.capacity : (Number(data.pricing?.capacity ?? data.capacity) || 100));

  const storedSeatsSold = typeof data.pricing?.seatsSold === 'number'
    ? data.pricing.seatsSold
    : (typeof data.seatsSold === 'number' ? data.seatsSold : (Number(data.pricing?.seatsSold ?? data.seatsSold) || 0));

  // If stored seatsSold is 0, dynamically cross-reference completed purchases
  const seatsSold = storedSeatsSold > 0 ? storedSeatsSold : (purchasesCount || 0);

  const publicMetadata = {
    title: rawTitle,
    summary: rawSummary,
    date: rawDate,
    format: rawFormat,
    speaker: rawSpeaker,
    location: rawLocation,
    posterImage: rawPoster,
    cost,
    capacity,
    seatsSold,
    isFree,
    ...(data.publicMetadata || {}),
  };
  // Explicitly ensure required fields are never overwritten with undefined
  publicMetadata.title = rawTitle;
  publicMetadata.summary = rawSummary;
  publicMetadata.date = rawDate;
  publicMetadata.format = rawFormat;
  publicMetadata.speaker = rawSpeaker;
  publicMetadata.location = rawLocation;
  publicMetadata.posterImage = rawPoster;
  publicMetadata.cost = cost;
  publicMetadata.capacity = capacity;
  publicMetadata.seatsSold = seatsSold;
  publicMetadata.isFree = isFree;

  const pricing = {
    currency: data.pricing?.currency || data.currency || 'INR',
    cost,
    isFree,
    capacity,
    seatsSold,
    showCapacity: data.pricing?.showCapacity !== undefined ? Boolean(data.pricing.showCapacity) : true,
    showSoldOut: data.pricing?.showSoldOut !== undefined ? Boolean(data.pricing.showSoldOut) : true,
  };

  const cmsState = {
    status: data.cmsState?.status || (data.status === 'upcoming' ? 'Published' : data.status || 'Published'),
    createdBy: data.cmsState?.createdBy || 'admin',
    lastModified: data.cmsState?.lastModified || new Date().toISOString(),
  };

  return {
    ...data,
    id: id || data.id,
    userId: data.userId || data.cmsState?.createdBy || 'admin',
    title: rawTitle,
    summary: rawSummary,
    date: rawDate,
    format: rawFormat,
    speaker: rawSpeaker,
    location: rawLocation,
    posterImage: rawPoster,
    cost,
    capacity,
    seatsSold,
    isFree,
    publicMetadata,
    pricing,
    cmsState,
    gatedContent,
  };
}

module.exports = async (req, res) => {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'OPTIONS, GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Rate Limiting (30 req/min)
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 30, keyPrefix: 'admin-events' })) {
    return;
  }

  try {
    const adminKey = req.headers['x-admin-key'];
    const configuredKey = process.env.ADMIN_KEY || ADMIN_SECRET;
    if (!adminKey || (!safeCompare(adminKey, ADMIN_SECRET) && !safeCompare(adminKey, configuredKey))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const action = req.query?.action;

    // Route POST ?action=verify
    if (req.method === 'POST' && (action === 'verify' || req.body?.action === 'verify')) {
      return res.status(200).json({ valid: true, success: true });
    }

    // Route DELETE or POST ?action=delete
    if (req.method === 'DELETE' || (req.method === 'POST' && action === 'delete')) {
      const eventId = req.query?.eventId || req.query?.id || req.body?.eventId || req.body?.id;
      if (!eventId) {
        return res.status(400).json({ error: 'Missing eventId' });
      }

      const batch = db.batch();
      batch.delete(db.collection('events').doc(eventId));
      batch.delete(db.collection('events_private').doc(eventId));
      await batch.commit();

      return res.status(200).json({ success: true, eventId });
    }

    // Route GET: Returns latest events from Firestore (both /events and /events_private), merging them for CMS display
    if (req.method === 'GET' || (req.method === 'POST' && action === 'list')) {
      const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 50, 1), 100);
      const startAfter = req.query?.startAfter || req.query?.cursor;
      const offset = parseInt(req.query?.offset, 10) || 0;

      let totalCount = 0;
      try {
        const countSnap = await db.collection('events').count().get();
        totalCount = countSnap.data().count;
      } catch {
        totalCount = 0;
      }

      // Chunk Query: Reverse-chronological events (latest first) to protect read quota
      let query = db.collection('events').orderBy('updatedAt', 'desc');

      if (startAfter) {
        try {
          const cursorDoc = await db.collection('events').doc(startAfter).get();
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
      const eventsSnap = await query.get();

      const eventIds = eventsSnap.docs.map((d) => d.id).filter(Boolean);

      // Quota Protection: Fetch private gated content ONLY for events in this chunk
      const privateMap = new Map();
      if (eventIds.length > 0) {
        try {
          const privRefs = eventIds.map((id) => db.collection('events_private').doc(id));
          const privDocs = await db.getAll(...privRefs);
          privDocs.forEach((doc) => {
            if (doc.exists) privateMap.set(doc.id, doc.data());
          });
        } catch (privErr) {
          console.warn('[admin-events] Private batch read error:', privErr.message);
        }
      }

      // Quota Protection: Tally purchases ONLY for events in this chunk
      const eventPurchasesCount = new Map();
      if (eventIds.length > 0) {
        for (let i = 0; i < eventIds.length; i += 30) {
          const batchIds = eventIds.slice(i, i + 30);
          try {
            const pSnap = await db.collection('purchases').where('eventId', 'in', batchIds).get();
            pSnap.docs.forEach((doc) => {
              const p = doc.data();
              const eventId = p.eventId || p.raw?.eventId;
              if (!eventId) return;
              const status = (p.status || 'completed').toLowerCase();
              if (status !== 'failed' && status !== 'refunded') {
                eventPurchasesCount.set(eventId, (eventPurchasesCount.get(eventId) || 0) + 1);
              }
            });
          } catch (pErr) {
            console.warn('[admin-events] Purchases query error:', pErr.message);
          }
        }
      }

      const events = eventsSnap.docs.map((doc) => {
        const data = doc.data();
        const id = doc.id;
        const priv = privateMap.get(id);

        let gatedContent;
        if (priv) {
          gatedContent = extractGatedContent(priv);
        } else if (data.gatedContent) {
          gatedContent = extractGatedContent(data.gatedContent);
        } else {
          gatedContent = extractGatedContent({});
        }

        const dynamicPurchases = eventPurchasesCount.get(id) || 0;
        return normalizeEvent(data, id, gatedContent, dynamicPurchases);
      });

      const hasMore = eventsSnap.docs.length === limit;
      const nextCursor = eventsSnap.docs.length > 0 ? eventsSnap.docs[eventsSnap.docs.length - 1].id : null;

      return res.status(200).json({
        success: true,
        events,
        total: totalCount || events.length,
        totalCount: totalCount || events.length,
        chunkCount: events.length,
        hasMore,
        nextCursor,
      });
    }

    // Route PUT / POST: Updates or Creates event
    if (req.method === 'PUT' || req.method === 'POST') {
      const payload = req.body?.event || req.body || {};
      const title = payload.publicMetadata?.title || payload.title || 'Untitled Event';
      let eventId = req.query?.eventId || req.query?.id || payload.id;

      // If an event ID is provided, check if it already exists
      if (eventId) {
        const publicRef = db.collection('events').doc(eventId);
        const existingSnap = await publicRef.get();

        if (existingSnap.exists) {
          const existing = existingSnap.data();

          const resolvedTitle = payload.publicMetadata?.title || payload.title || existing.publicMetadata?.title || existing.title || 'Untitled Event';
          const resolvedDate = payload.publicMetadata?.date || payload.date || existing.publicMetadata?.date || existing.date || '';
          const resolvedFormat = payload.publicMetadata?.format || payload.format || existing.publicMetadata?.format || existing.format || 'Live webinar';
          const resolvedSpeaker = payload.publicMetadata?.speaker || payload.speaker || existing.publicMetadata?.speaker || existing.speaker || '';
          const resolvedLocation = payload.publicMetadata?.location || payload.location || existing.publicMetadata?.location || existing.location || 'Online';
          const resolvedSummary = payload.publicMetadata?.summary || payload.summary || existing.publicMetadata?.summary || existing.summary || '';
          const resolvedPoster = payload.publicMetadata?.posterImage || payload.posterImage || payload.image || existing.publicMetadata?.posterImage || existing.image || '';
          const resolvedCost = typeof payload.pricing?.cost === 'number' ? payload.pricing.cost : (Number(payload.pricing?.cost) || 0);
          const resolvedIsFree = payload.pricing?.isFree !== undefined ? Boolean(payload.pricing.isFree) : (resolvedCost === 0);
          const resolvedCapacity = typeof payload.pricing?.capacity === 'number' ? payload.pricing.capacity : (existing.pricing?.capacity ?? existing.capacity ?? 100);
          const resolvedSeatsSold = typeof payload.pricing?.seatsSold === 'number' ? payload.pricing.seatsSold : (existing.pricing?.seatsSold ?? existing.seatsSold ?? 0);

          const updatedPublic = {
            ...existing,
            title: resolvedTitle,
            date: resolvedDate,
            format: resolvedFormat,
            speaker: resolvedSpeaker,
            location: resolvedLocation,
            summary: resolvedSummary,
            image: resolvedPoster,
            posterImage: resolvedPoster,
            cost: resolvedCost,
            isFree: resolvedIsFree,
            capacity: resolvedCapacity,
            seatsSold: resolvedSeatsSold,
            cmsState: {
              ...(existing.cmsState || {}),
              ...(payload.cmsState || {}),
              lastModified: new Date().toISOString(),
            },
            pricing: {
              currency: payload.pricing?.currency || existing.pricing?.currency || 'INR',
              cost: resolvedCost,
              isFree: resolvedIsFree,
              capacity: resolvedCapacity,
              seatsSold: resolvedSeatsSold,
              showCapacity: payload.pricing?.showCapacity !== undefined ? Boolean(payload.pricing.showCapacity) : (existing.pricing?.showCapacity ?? true),
              showSoldOut: payload.pricing?.showSoldOut !== undefined ? Boolean(payload.pricing.showSoldOut) : (existing.pricing?.showSoldOut ?? true),
            },
            publicMetadata: {
              ...(existing.publicMetadata || {}),
              ...(payload.publicMetadata || {}),
              title: resolvedTitle,
              summary: resolvedSummary,
              date: resolvedDate,
              format: resolvedFormat,
              speaker: resolvedSpeaker,
              location: resolvedLocation,
              posterImage: resolvedPoster,
            },
          };
          delete updatedPublic.gatedContent;

          const batch = db.batch();
          batch.set(publicRef, updatedPublic, { merge: true });

          let gatedContent = undefined;
          if (payload.gatedContent !== undefined) {
            const privateRef = db.collection('events_private').doc(eventId);
            gatedContent = extractGatedContent(payload.gatedContent);
            batch.set(
              privateRef,
              {
                eventId,
                ...gatedContent,
                gatedContent,
              },
              { merge: true }
            );
          }

          await batch.commit();

          return res.status(200).json({
            success: true,
            id: eventId,
            event: normalizeEvent(updatedPublic, eventId, gatedContent || extractGatedContent({}), updatedPublic.seatsSold),
          });
        } else if (req.method === 'PUT') {
          // If explicit PUT method for a non-existing doc, return 404
          return res.status(404).json({ error: 'Event not found' });
        }
        // If POST (?action=save) for a new event ID, proceed to create it using this eventId!
      } else {
        eventId = generateSlug(title);
      }

      // Create new event
      const publicData = {
        id: eventId,
        cmsState: {
          status: payload.cmsState?.status || 'Published',
          createdBy: payload.cmsState?.createdBy || 'admin',
          lastModified: new Date().toISOString(),
        },
        pricing: {
          currency: payload.pricing?.currency || 'INR',
          cost: typeof payload.pricing?.cost === 'number' ? payload.pricing.cost : (Number(payload.pricing?.cost) || 0),
          isFree: payload.pricing?.isFree !== undefined ? Boolean(payload.pricing.isFree) : (Number(payload.pricing?.cost) === 0),
          capacity: typeof payload.pricing?.capacity === 'number' ? payload.pricing.capacity : 100,
          seatsSold: typeof payload.pricing?.seatsSold === 'number' ? payload.pricing.seatsSold : 0,
          showCapacity: payload.pricing?.showCapacity !== undefined ? Boolean(payload.pricing.showCapacity) : true,
          showSoldOut: payload.pricing?.showSoldOut !== undefined ? Boolean(payload.pricing.showSoldOut) : true,
        },
        publicMetadata: {
          title: title,
          summary: payload.publicMetadata?.summary || payload.summary || '',
          date: payload.publicMetadata?.date || payload.date || '',
          format: payload.publicMetadata?.format || payload.format || 'Live webinar',
          speaker: payload.publicMetadata?.speaker || payload.speaker || '',
          location: payload.publicMetadata?.location || payload.location || 'Online',
          posterImage: payload.publicMetadata?.posterImage || payload.posterImage || payload.image || '',
        },
      };

      const gatedContent = extractGatedContent(payload.gatedContent || {});
      const privateData = {
        eventId,
        ...gatedContent,
        gatedContent,
      };

      const batch = db.batch();
      batch.set(db.collection('events').doc(eventId), publicData);
      batch.set(db.collection('events_private').doc(eventId), privateData);
      await batch.commit();

      return res.status(201).json({
        success: true,
        id: eventId,
        event: normalizeEvent(publicData, eventId, gatedContent, 0),
      });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (error) {
    console.error('Admin events error:', error);
    return res.status(500).json({ error: error.message });
  }
};
