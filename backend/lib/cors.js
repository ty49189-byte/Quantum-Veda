/**
 * Standardized CORS headers and preflight handling for Vercel Serverless Functions
 */
function setCors(res, allowedMethods = 'GET, POST, OPTIONS, PUT, DELETE') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', allowedMethods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-admin-key');
}

function handleCorsPreflight(req, res, allowedMethods = 'GET, POST, OPTIONS, PUT, DELETE') {
  setCors(res, allowedMethods);
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return true;
  }
  return false;
}

module.exports = {
  setCors,
  handleCorsPreflight
};
