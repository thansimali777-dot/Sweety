const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authorization = req.headers.authorization;

  if (typeof authorization !== 'string' || authorization.trim() === '') {
    return res.status(401).json({
      success: false,
      message: 'Authorization token is required.'
    });
  }

  const parts = authorization.trim().split(/\s+/);

  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer' || !parts[1]) {
    return res.status(401).json({
      success: false,
      message: 'Invalid authorization format. Use Bearer token.'
    });
  }

  let decodedToken;

  try {
    decodedToken = jwt.verify(parts[1], process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.'
    });
  }

  if (
    typeof decodedToken !== 'object' ||
    decodedToken === null ||
    !Number.isInteger(decodedToken.userId) ||
    decodedToken.userId < 1
  ) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.'
    });
  }

  req.userId = decodedToken.userId;
  return next();
}

module.exports = authenticateToken;
