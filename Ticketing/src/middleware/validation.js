const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    let data;

    switch (source) {
      case 'body':
        data = req.body;
        break;
      case 'query':
        data = req.query;
        break;
      case 'params':
        data = req.params;
        break;
      default:
        data = req.body;
    }

    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      error.isJoi = true;
      return next(error);
    }

    switch (source) {
      case 'body':
        req.body = value;
        break;
      case 'query':
        req.query = value;
        break;
      case 'params':
        req.params = value;
        break;
    }

    next();
  };
};

const rateLimiter = (maxRequests = 100, windowMs = 60000) => {
  const requests = new Map();

  return (req, res, next) => {
    const clientId = req.ip || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;

    if (!requests.has(clientId)) {
      requests.set(clientId, []);
    }

    const clientRequests = requests.get(clientId);

    const validRequests = clientRequests.filter(timestamp => timestamp > windowStart);
    requests.set(clientId, validRequests);

    if (validRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Max ${maxRequests} requests per ${windowMs / 1000} seconds.`,
        retryAfter: Math.ceil((validRequests[0] - windowStart) / 1000)
      });
    }

    validRequests.push(now);
    next();
  };
};

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Valid authorization token required'
    });
  }

  const token = authHeader.substring(7);
  const expectedToken = process.env.API_SECRET_KEY;

  if (!expectedToken || token !== expectedToken) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Invalid authorization token'
    });
  }

  next();
};

const requireRFIDAccess = (req, res, next) => {
  const rfidToken = req.headers['x-rfid-token'];
  const expectedRFIDToken = process.env.RFID_ACCESS_TOKEN;

  if (!expectedRFIDToken || rfidToken !== expectedRFIDToken) {
    return res.status(403).json({
      success: false,
      error: 'Forbidden',
      message: 'RFID access token required'
    });
  }

  next();
};

module.exports = {
  validate,
  rateLimiter,
  authMiddleware,
  requireRFIDAccess
};