const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');

const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).populate('assignedBase');
    if (!user || !user.isActive) return res.status(401).json({ message: 'Unauthorized' });

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Access denied: insufficient permissions' });
  }
  next();
};

const logAction = (action, module) => async (req, res, next) => {
  const originalJson = res.json.bind(res);
  res.json = async (data) => {
    try {
      await AuditLog.create({
        action,
        module,
        user: req.user?._id,
        username: req.user?.username,
        role: req.user?.role,
        details: { body: req.body, params: req.params, query: req.query, responseStatus: res.statusCode },
        ipAddress: req.ip || req.connection?.remoteAddress,
        success: res.statusCode < 400
      });
    } catch (e) { /* silent */ }
    return originalJson(data);
  };
  next();
};

module.exports = { authenticate, authorize, logAction };
