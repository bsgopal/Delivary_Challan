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

    // ── Platform owner / Admin bypass – MAX ROLE ACCESS ──────────────────────
    if (decoded.isPlatformOwner || decoded.role === 'admin') {
      req.isPlatformOwner = true;
      req.isAdmin = true;
      const validUserId = (decoded.id && mongoose.Types.ObjectId.isValid(decoded.id))
        ? new mongoose.Types.ObjectId(decoded.id)
        : new mongoose.Types.ObjectId('ffffffffffffffffffffffff');

      req.user = {
        _id: validUserId,
        id: validUserId.toString(),
        name: decoded.name || process.env.PLATFORM_OWNER_NAME || 'Admin',
        mobileNumber: decoded.mobileNumber || process.env.PLATFORM_OWNER_MOBILE,
        email: decoded.email || process.env.PLATFORM_OWNER_EMAIL,
        role: 'admin'
      };

      const validLicenceId = (decoded.licenceId && mongoose.Types.ObjectId.isValid(decoded.licenceId))
        ? new mongoose.Types.ObjectId(decoded.licenceId)
        : new mongoose.Types.ObjectId('000000000000000000000000');

      req.licenceId = validLicenceId;
      return next();
    }

    // ── Regular user – CHECK LICENCE & ROLE ─────────────────────────────────
    const user = await User.findById(decoded.id).select('-password -otp -otpExpiry');
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    req.user = user;

    // ── Admin user bypass (Maximum Role) ──────────────────────────────────
    if (user.role === 'admin') {
      req.isPlatformOwner = true;
      req.isAdmin = true;
      if (user.licenceId) {
        const licence = await Licence.findById(user.licenceId);
        if (licence) {
          req.licence = licence;
          req.licenceId = licence._id;
        } else {
          req.licenceId = user.licenceId;
        }
      } else {
        req.licenceId = new mongoose.Types.ObjectId('000000000000000000000000');
      }
      return next();
    }

    // ── Licence validation for non-admin users ──────────────────────────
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
 * Restrict to Admin / System Owner only (Admin is maximum role)
 */
const platformOwnerOnly = (req, res, next) => {
  if (!req.isPlatformOwner && req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

/**
 * Require a valid licenceId (run after protect)
 */
const requireLicence = (req, res, next) => {
  if (req.isPlatformOwner || req.isAdmin || req.user?.role === 'admin') {
    if (!req.licenceId) req.licenceId = req.user?.licenceId || new mongoose.Types.ObjectId('000000000000000000000000');
    return next();
  }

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

module.exports = { protect, platformOwnerOnly, adminOnly: platformOwnerOnly, requireLicence };
