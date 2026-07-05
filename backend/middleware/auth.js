const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const Licence = require('../models/Licence');

/**
 * Protect routes – require valid JWT.
 * After this middleware:
 *   req.user          – User document (or null for platform owner)
 *   req.isPlatformOwner – true if this is the platform owner
 *   req.licence       – Licence document (for regular users with active licence)
 *   req.licenceId     – shortcut: the licence's _id (ObjectId)
 */
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Not authorised – no token' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ── Platform owner bypass – NO LICENCE CHECKING ──────────────────────
    if (decoded.isPlatformOwner) {
      req.isPlatformOwner = true;
      req.user = {
        _id: new mongoose.Types.ObjectId('ffffffffffffffffffffffff'),
        id: 'ffffffffffffffffffffffff',
        name: process.env.PLATFORM_OWNER_NAME || 'Platform Owner',
        mobileNumber: process.env.PLATFORM_OWNER_MOBILE,
        email: process.env.PLATFORM_OWNER_EMAIL,
        role: 'platform_owner'
      };
      // Use system licence ObjectId for platform owner
      req.licenceId = new mongoose.Types.ObjectId('000000000000000000000000');
      return next();
    }

    // ── Regular user – CHECK LICENCE ───────────────────────────────────────
    const user = await User.findById(decoded.id).select('-password -otp -otpExpiry');
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = user;

    // ── Licence validation for regular users only ──────────────────────────
    if (user.licenceId) {
      const licence = await Licence.findById(user.licenceId);
      if (!licence) {
        return res.status(403).json({ error: 'Licence not found', code: 'LICENCE_NOT_FOUND' });
      }
      if (licence.isExpired()) {
        // Update status in DB
        licence.status = 'expired';
        await licence.save();
        return res.status(403).json({ error: 'Licence has expired', code: 'LICENCE_EXPIRED' });
      }
      req.licence = licence;
      req.licenceId = licence._id;
    }

    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalid or expired' });
  }
};

/**
 * Restrict to platform owner only
 */
const platformOwnerOnly = (req, res, next) => {
  if (!req.isPlatformOwner) {
    return res.status(403).json({ error: 'Platform owner access only' });
  }
  next();
};

/**
 * Require a valid licenceId (run after protect)
 */
const requireLicence = (req, res, next) => {
  // Platform owner already has a system licenceId assigned in 'protect'
  if (req.isPlatformOwner) return next();

  if (!req.licenceId && !req.user?.licenceId) {
    return res.status(403).json({
      error: 'No active licence found. Please activate your licence.',
      code: 'NO_LICENCE'
    });
  }
  // Ensure req.licenceId is always set
  if (!req.licenceId) req.licenceId = req.user.licenceId;
  next();
};

module.exports = { protect, platformOwnerOnly, requireLicence };
