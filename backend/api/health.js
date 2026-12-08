const { isInitialized } = require('../lib/firebase');
const { handleCorsPreflight } = require('../lib/cors');
const { checkRateLimit } = require('../lib/rate-limiter');

module.exports = (req, res) => {
  if (handleCorsPreflight(req, res, 'GET')) return;

  if (req.method !== 'GET') return res.status(405).send('Method Not Allowed');

  // Rate Limiting: 60 requests per minute
  if (!checkRateLimit(req, res, { windowMs: 60000, maxRequests: 60, keyPrefix: 'health' })) {
    return;
  }

  res.status(200).json({ 
    status: 'ok', 
    service: 'quantum-veda-backend',
    version: '3.3',
    firebase: isInitialized(),
    timestamp: new Date().toISOString()
  });
};
