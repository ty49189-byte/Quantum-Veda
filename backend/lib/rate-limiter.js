/**
 * Quantum Veda - Sliding Window In-Memory Rate Limiter & DDoS Shield
 * 
 * Enforces per-client and per-user rate limits across backend API endpoints using an
 * in-memory sliding window timestamp log with automated garbage collection,
 * multi-hop proxy IP resolution, and LRU eviction bounds.
 */

const net = require('net');

const rateLimitStore = new Map();
const MAX_ENTRIES = 10000;
let requestCounter = 0;

/**
 * Validates, normalizes, and sanitizes raw IP candidates.
 * - Strips port numbers if present (e.g. "192.168.1.1:8080" or "[::1]:8080")
 * - Normalizes IPv4-mapped IPv6 addresses (e.g. "::ffff:192.0.2.1" -> "192.0.2.1")
 * - Validates format using Node's native net.isIP
 * Returns clean IP string, or null if invalid/spoofed.
 */
function sanitizeIp(raw) {
  if (!raw || typeof raw !== 'string') return null;
  let ip = raw.trim();

  // Handle bracketed IPv6 with port e.g. [2001:db8::1]:8080
  if (ip.startsWith('[') && ip.includes(']')) {
    ip = ip.slice(1, ip.indexOf(']'));
  } else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) {
    // IPv4 with port e.g. 192.168.1.1:3000
    ip = ip.split(':')[0];
  }

  // Handle IPv4-mapped IPv6 address (::ffff:192.168.1.1)
  if (ip.startsWith('::ffff:')) {
    const candidate = ip.substring(7);
    if (net.isIPv4(candidate)) {
      ip = candidate;
    }
  }

  // Validate format using node's built-in net.isIP (returns 4, 6, or 0)
  return net.isIP(ip) !== 0 ? ip : null;
}

/**
 * Extracts client IP from request headers or socket.
 * Handles multi-hop reverse proxies safely:
 * 1. cf-connecting-ip (Cloudflare edge proxy header)
 * 2. x-real-ip (Trusted reverse proxy header)
 * 3. x-forwarded-for (Chain of proxies; extracts first valid client IP)
 * 4. req.socket?.remoteAddress / req.connection?.remoteAddress
 * 5. Fallback to '127.0.0.1'
 */
function extractClientIp(req) {
  if (!req) return '127.0.0.1';
  const headers = req.headers || {};

  // 1. Cloudflare edge proxy header
  const cfConnectingIp = headers['cf-connecting-ip'];
  if (typeof cfConnectingIp === 'string') {
    const clean = sanitizeIp(cfConnectingIp);
    if (clean) return clean;
  }

  // 2. Standard single-hop reverse proxy header
  const xRealIp = headers['x-real-ip'];
  if (typeof xRealIp === 'string') {
    const clean = sanitizeIp(xRealIp);
    if (clean) return clean;
  }

  // 3. Multi-hop X-Forwarded-For header
  const xForwardedFor = headers['x-forwarded-for'];
  if (typeof xForwardedFor === 'string' && xForwardedFor.trim()) {
    const hops = xForwardedFor.split(',');
    for (const hop of hops) {
      const clean = sanitizeIp(hop);
      if (clean) return clean;
    }
  }

  // 4. Direct socket / connection remote address
  const socketIp = req.socket?.remoteAddress || req.connection?.remoteAddress;
  if (typeof socketIp === 'string') {
    const clean = sanitizeIp(socketIp);
    if (clean) return clean;
  }

  return '127.0.0.1';
}

/**
 * Extracts authenticated user ID from Authorization header or req.user if present.
 */
function extractAuthenticatedUid(req) {
  if (!req) return null;
  if (req.user?.uid) return String(req.user.uid);
  if (req.userId) return String(req.userId);

  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const parts = token.split('.');
      if (parts.length === 3) {
        try {
          const payloadJson = Buffer.from(parts[1], 'base64').toString('utf8');
          const payload = JSON.parse(payloadJson);
          if (payload && (payload.uid || payload.user_id || payload.sub)) {
            return String(payload.uid || payload.user_id || payload.sub);
          }
        } catch (_) {
          // ignore malformed token payload
        }
      }
      return token.slice(-16);
    }
  }
  return null;
}

/**
 * Sweeps the Map to remove expired timestamp entries and empty keys.
 */
function cleanupStaleEntries(now = Date.now(), windowMs = 60000) {
  const cutoff = now - windowMs;
  for (const [key, timestamps] of rateLimitStore.entries()) {
    const valid = timestamps.filter(t => t > cutoff);
    if (valid.length === 0) {
      rateLimitStore.delete(key);
    } else if (valid.length !== timestamps.length) {
      rateLimitStore.set(key, valid);
    }
  }
}

/**
 * Resets the in-memory store (used in test suites).
 */
function resetStore() {
  rateLimitStore.clear();
  requestCounter = 0;
}

/**
 * Rate limiter middleware function.
 * 
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {Object} [options]
 * @param {number} [options.windowMs=60000] Sliding window in milliseconds
 * @param {number} [options.maxRequests=15] Max allowed requests within window
 * @param {string} [options.keyPrefix='rate'] Prefix for the cache key
 * @returns {boolean} true if request allowed, false if limit exceeded and 429 returned
 */
function checkRateLimit(req, res, options = {}) {
  const {
    windowMs = 60000,
    maxRequests = 15,
    keyPrefix = 'rate'
  } = options;

  const now = Date.now();
  const windowStart = now - windowMs;

  // Automated periodic cleanup & memory bounding
  requestCounter++;
  if (requestCounter % 50 === 0 || rateLimitStore.size > MAX_ENTRIES) {
    cleanupStaleEntries(now, windowMs);
    
    // If still exceeding MAX_ENTRIES after cleanup, evict oldest 20% entries (LRU/FIFO)
    if (rateLimitStore.size > MAX_ENTRIES) {
      const keysToEvict = Math.floor(MAX_ENTRIES * 0.2);
      let count = 0;
      for (const k of rateLimitStore.keys()) {
        rateLimitStore.delete(k);
        count++;
        if (count >= keysToEvict) break;
      }
    }
  }

  // Identify client (IP + authenticated user)
  const clientIp = extractClientIp(req);
  const uid = extractAuthenticatedUid(req);
  
  // Dual-tier keys: Enforce IP rate limiting so fake token sweeps cannot bypass IP quota
  const ipKey = `${keyPrefix}:ip:${clientIp}`;
  const userKey = uid ? `${keyPrefix}:user:${uid}` : null;

  // Check IP limit
  let ipTimestamps = rateLimitStore.get(ipKey) || [];
  ipTimestamps = ipTimestamps.filter(t => t > windowStart);

  // Check user limit if authenticated
  let userTimestamps = userKey ? (rateLimitStore.get(userKey) || []) : [];
  if (userKey) {
    userTimestamps = userTimestamps.filter(t => t > windowStart);
  }

  const isIpExceeded = ipTimestamps.length >= maxRequests;
  const isUserExceeded = userKey && userTimestamps.length >= maxRequests;

  if (isIpExceeded || isUserExceeded) {
    const activeTimestamps = isIpExceeded ? ipTimestamps : userTimestamps;
    const oldestTimestamp = activeTimestamps[0] || (now - windowMs);
    const timeRemaining = Math.max(0, (oldestTimestamp + windowMs) - now);
    const retryAfterSeconds = Math.max(1, Math.ceil(timeRemaining / 1000));
    const resetTimeEpochSeconds = Math.ceil((oldestTimestamp + windowMs) / 1000);

    if (res && typeof res.setHeader === 'function') {
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('X-RateLimit-Reset', String(resetTimeEpochSeconds));
      res.setHeader('Retry-After', String(retryAfterSeconds));
    }

    const payload = {
      error: 'Too Many Requests',
      message: 'Too many requests. Please wait before trying again.',
      retryAfter: retryAfterSeconds,
      retryAfterSeconds: retryAfterSeconds
    };

    if (res) {
      if (typeof res.status === 'function') {
        res.status(429);
        if (typeof res.json === 'function') {
          res.json(payload);
        } else if (typeof res.send === 'function') {
          res.setHeader?.('Content-Type', 'application/json');
          res.send(JSON.stringify(payload));
        } else {
          res.setHeader?.('Content-Type', 'application/json');
          res.end?.(JSON.stringify(payload));
        }
      } else {
        res.statusCode = 429;
        if (typeof res.setHeader === 'function') {
          res.setHeader('Content-Type', 'application/json');
        }
        res.end?.(JSON.stringify(payload));
      }
    }

    return false;
  }

  // Record this request under IP
  ipTimestamps.push(now);
  rateLimitStore.set(ipKey, ipTimestamps);

  // Record under user if authenticated
  if (userKey) {
    userTimestamps.push(now);
    rateLimitStore.set(userKey, userTimestamps);
  }

  const activeTimestamps = ipTimestamps;
  const remaining = Math.max(0, maxRequests - activeTimestamps.length);
  const oldestTimestamp = activeTimestamps[0] || now;
  const resetTimeEpochSeconds = Math.ceil((oldestTimestamp + windowMs) / 1000);

  if (res && typeof res.setHeader === 'function') {
    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(resetTimeEpochSeconds));
  }

  return true;
}

module.exports = {
  checkRateLimit,
  extractClientIp,
  extractAuthenticatedUid,
  sanitizeIp,
  cleanupStaleEntries,
  resetStore,
  _store: rateLimitStore
};
