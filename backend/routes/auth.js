const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { sendOTPEmail } = require('../utils/email');
const { generateOTP } = require('../utils/licence');

// ─── Generate JWT ────────────────────────────────────────────────────────────
function signToken(user, isPlatformOwner = false) {
  return jwt.sign(
    { id: user._id || 'platform_owner', isPlatformOwner },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// ─── POST /api/auth/login ────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { mobileNumber, password } = req.body;
  if (!mobileNumber || !password) {
    return res.status(400).json({ error: 'Mobile number and password required' });
  }

  try {
    // Platform owner check (env-only first, then fallback to DB)
    if (
      mobileNumber === process.env.PLATFORM_OWNER_MOBILE &&
      password === process.env.PLATFORM_OWNER_PASSWORD
    ) {
      const ownerUser = {
        _id: 'platform_owner',
        id: 'platform_owner',
        mobileNumber: process.env.PLATFORM_OWNER_MOBILE,
        name: process.env.PLATFORM_OWNER_NAME || 'Platform Owner',
        email: process.env.PLATFORM_OWNER_EMAIL,
        role: 'platform_owner'
      };
      const token = signToken(ownerUser, true);
      return res.json({ success: true, token, user: ownerUser, isPlatformOwner: true });
    }

    // Regular user
    const user = await User.findOne({ mobileNumber });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Check if this is a platform owner in DB (admin user with no licenceId)
    if (user.role === 'admin' && !user.licenceId) {
      // Treat DB admin with no licence as platform owner
      if (!(await user.matchPassword(password))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = signToken(user, true);
      return res.json({ success: true, token, user, isPlatformOwner: true });
    }

    // Regular licensed user
    if (!(await user.matchPassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: 'Account is deactivated' });
    }

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: user.toJSON(),
      isPlatformOwner: false
    });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── POST /api/auth/forgot-password ──────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  const { mobileNumber } = req.body;
  if (!mobileNumber) return res.status(400).json({ error: 'Mobile number required' });

  try {
    const user = await User.findOne({ mobileNumber });
    if (!user) return res.status(404).json({ error: 'No user with this mobile number' });

    const otp = generateOTP();
    const expiry = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRY_MINUTES) || 10) * 60 * 1000);

    user.otp = otp;
    user.otpExpiry = expiry;
    await user.save();

    await sendOTPEmail(user.email, otp, 'password reset');

    res.json({ success: true, message: `OTP sent to registered email ${maskEmail(user.email)}` });
  } catch (err) {
    console.error('[forgot-password]', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// ─── POST /api/auth/reset-password ───────────────────────────────────────────
router.post('/reset-password', async (req, res) => {
  const { mobileNumber, otp, newPassword } = req.body;
  if (!mobileNumber || !otp || !newPassword) {
    return res.status(400).json({ error: 'Mobile number, OTP and new password required' });
  }

  try {
    const user = await User.findOne({ mobileNumber });
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!user.otp || user.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    if (!user.otpExpiry || new Date() > user.otpExpiry) {
      return res.status(400).json({ error: 'OTP has expired' });
    }

    user.password = newPassword; // will be hashed by pre-save hook
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    console.error('[reset-password]', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── Utility ─────────────────────────────────────────────────────────────────
function maskEmail(email) {
  const [local, domain] = email.split('@');
  return `${local[0]}***@${domain}`;
}

module.exports = router;
