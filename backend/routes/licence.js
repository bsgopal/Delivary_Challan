const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Licence = require('../models/Licence');
const User = require('../models/User');
const Settings = require('../models/Settings');
const { protect, platformOwnerOnly } = require('../middleware/auth');
const { encryptLicence, decryptLicence, generateOTP, calcExpiryDate } = require('../utils/licence');
const { sendOTPEmail, sendLicenceGeneratedEmail } = require('../utils/email');

// ─── In-memory OTP store (keyed by session token, clears after use) ───────────
const pendingOTPs = new Map();

function maskEmail(email) {
  if (!email || !email.includes('@')) return '***';
  const [local, domain] = email.split('@');
  return `${local[0]}***@${domain}`;
}

// ─── POST /api/licence/generate/request-otp  (Platform owner) ────────────────
router.post('/generate/request-otp', protect, platformOwnerOnly, async (req, res) => {
  try {
    const otp = generateOTP();
    const expiry = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRY_MINUTES) || 10) * 60 * 1000);

    // Use a unique session key so multiple concurrent requests don't collide
    const sessionKey = `gen_${Date.now()}`;
    pendingOTPs.set(sessionKey, { otp, expiry });

    // Clean up expired entries
    for (const [k, v] of pendingOTPs) {
      if (new Date() > v.expiry) pendingOTPs.delete(k);
    }

    await sendOTPEmail(process.env.PLATFORM_OWNER_EMAIL, otp, 'licence generation');

    res.json({ success: true, message: 'OTP sent to platform owner email', sessionKey });
  } catch (err) {
    console.error('[generate otp]', err.message);
    res.status(500).json({ error: 'Failed to send OTP. Check SMTP settings in .env' });
  }
});

// ─── POST /api/licence/generate  (Platform owner) ─────────────────────────────
router.post('/generate', protect, platformOwnerOnly, async (req, res) => {
  const { companyName, mobileNumber, email, adminMobile, adminPassword,
          validityDays, amount, notes, otp, sessionKey } = req.body;

  if (!companyName || !mobileNumber || !email || !adminMobile || !adminPassword || !validityDays || !otp) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Verify OTP — check by sessionKey first, fall back to scanning all pending
  let matched = false;
  if (sessionKey && pendingOTPs.has(sessionKey)) {
    const pending = pendingOTPs.get(sessionKey);
    if (pending.otp === otp && new Date() <= pending.expiry) {
      matched = true;
      pendingOTPs.delete(sessionKey);
    }
  } else {
    // Fallback: scan all pending OTPs (handles cases where sessionKey was lost)
    for (const [k, v] of pendingOTPs) {
      if (v.otp === otp && new Date() <= v.expiry) {
        matched = true;
        pendingOTPs.delete(k);
        break;
      }
    }
  }

  if (!matched) {
    return res.status(400).json({ error: 'Invalid or expired OTP' });
  }

  try {
    const adminPasswordHash = await bcrypt.hash(adminPassword, 12);

    const payload = {
      companyName, mobileNumber, email, adminMobile,
      validityDays: parseInt(validityDays),
      createdAt: new Date().toISOString()
    };

    const licenceToken = encryptLicence(payload);

    const startDate = new Date();
    const expiryDate = calcExpiryDate(parseInt(validityDays));

    const licence = await Licence.create({
      companyName, mobileNumber, email, adminMobile, adminPasswordHash,
      validityDays: parseInt(validityDays),
      amount: parseFloat(amount) || 0,
      notes: notes || '',
      licenceToken,
      status: 'active',       // ← active immediately, no activation step needed
      startDate,
      expiryDate
    });

    // Create the user account immediately so client can log in right away
    const existingUser = await User.findOne({ mobileNumber: adminMobile });
    if (!existingUser) {
      await User.collection.insertOne({
        name: companyName,
        mobileNumber: adminMobile,
        email,
        password: adminPasswordHash,
        companyName,
        role: 'admin',
        licenceId: licence._id,
        isActive: true,
        otp: null,
        otpExpiry: null,
        createdAt: new Date()
      });
    } else {
      existingUser.licenceId = licence._id;
      existingUser.isActive = true;
      await existingUser.save();
    }

    // Create default settings for this licence
    const existingSettings = await Settings.findOne({ licenceId: licence._id });
    if (!existingSettings) {
      await Settings.create({ licenceId: licence._id, companyInfo: { name: companyName } });
    }

    // Send confirmation email to platform owner
    try {
      await sendLicenceGeneratedEmail(process.env.PLATFORM_OWNER_EMAIL, {
        companyName, mobileNumber, email, adminMobile, validityDays,
        amount: amount || 0, licenceToken
      });
    } catch (emailErr) {
      console.warn('[generate] Confirmation email failed:', emailErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Licence generated and activated successfully',
      licenceToken,
      licenceId: licence._id,
      expiryDate
    });
  } catch (err) {
    console.error('[generate]', err.message);
    res.status(500).json({ error: 'Failed to generate licence' });
  }
});

// ─── POST /api/licence/activate/request-otp  (User) ──────────────────────────
router.post('/activate/request-otp', async (req, res) => {
  const { licenceToken } = req.body;
  if (!licenceToken) return res.status(400).json({ error: 'Licence token required' });

  // Sanitise token – strip whitespace/newlines that can appear after copy-paste
  const cleanToken = licenceToken.trim().replace(/\s+/g, '');

  try {
    // Validate token can be decrypted
    try { decryptLicence(cleanToken); }
    catch (decryptErr) {
      console.error('[activate/request-otp] decrypt failed:', decryptErr.message);
      return res.status(400).json({ error: 'Invalid licence token – cannot decrypt. Make sure you copied the full token.' });
    }

    const licence = await Licence.findOne({ licenceToken: cleanToken });
    if (!licence) return res.status(404).json({ error: 'Licence not found in system' });
    if (licence.status === 'revoked') return res.status(403).json({ error: 'This licence has been revoked' });

    const isRenewal = licence.status === 'active' || licence.status === 'expired';

    const otp = generateOTP();
    const expiry = new Date(Date.now() + (parseInt(process.env.OTP_EXPIRY_MINUTES) || 10) * 60 * 1000);

    licence.activationOtp = otp;
    licence.activationOtpExpiry = expiry;
    await licence.save();

    try {
      await sendOTPEmail(licence.email, otp, isRenewal ? 'licence renewal' : 'licence activation');
    } catch (emailErr) {
      console.error('[activate otp] Email send failed:', emailErr.message);
      return res.status(500).json({ error: 'Failed to send OTP email. Check email config.' });
    }

    res.json({
      success: true,
      message: `OTP sent to ${maskEmail(licence.email)}`,
      isRenewal,
      companyName: licence.companyName
    });
  } catch (err) {
    console.error('[activate/request-otp]', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── POST /api/licence/activate  (User) ──────────────────────────────────────
router.post('/activate', async (req, res) => {
  const { licenceToken, otp } = req.body;
  if (!licenceToken || !otp) return res.status(400).json({ error: 'Licence token and OTP required' });

  // Sanitise token
  const cleanToken = licenceToken.trim().replace(/\s+/g, '');

  try {
    const licence = await Licence.findOne({ licenceToken: cleanToken });
    if (!licence) return res.status(404).json({ error: 'Licence not found' });
    if (licence.status === 'revoked') return res.status(403).json({ error: 'Licence has been revoked' });

    if (!licence.activationOtp || licence.activationOtp !== otp.trim()) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }
    if (!licence.activationOtpExpiry || new Date() > licence.activationOtpExpiry) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }

    const isRenewal = licence.status === 'active' || licence.status === 'expired';
    const startDate = new Date();
    const expiryDate = calcExpiryDate(licence.validityDays);

    licence.startDate = startDate;
    licence.expiryDate = expiryDate;
    licence.status = 'active';
    licence.activationOtp = null;
    licence.activationOtpExpiry = null;

    if (isRenewal) {
      licence.renewalCount += 1;
      licence.lastRenewalDate = startDate;
    }

    await licence.save();

    if (!isRenewal) {
      // First activation – create the user account
      const existingUser = await User.findOne({ mobileNumber: licence.adminMobile });
      if (!existingUser) {
        // Insert directly with already-hashed password to bypass double-hashing
        await User.collection.insertOne({
          name: licence.companyName,
          mobileNumber: licence.adminMobile,
          email: licence.email,
          password: licence.adminPasswordHash,
          companyName: licence.companyName,
          role: 'admin',
          licenceId: licence._id,
          isActive: true,
          otp: null,
          otpExpiry: null,
          createdAt: new Date()
        });
      } else {
        // User exists (re-activation after deletion?) – update licence link
        existingUser.licenceId = licence._id;
        await existingUser.save();
      }

      // Create default settings for this licence if not exists
      const existingSettings = await Settings.findOne({ licenceId: licence._id });
      if (!existingSettings) {
        await Settings.create({
          licenceId: licence._id,
          companyInfo: { name: licence.companyName }
        });
      }
    }

    res.json({
      success: true,
      message: isRenewal ? 'Licence renewed successfully' : 'Licence activated. You can now log in.',
      isRenewal,
      expiryDate,
      companyName: licence.companyName
    });
  } catch (err) {
    console.error('[activate]', err.message);
    res.status(500).json({ error: 'Activation failed. Please try again.' });
  }
});

// ─── GET /api/licence/status  (Any logged-in user) ────────────────────────────
router.get('/status', protect, async (req, res) => {
  if (req.isPlatformOwner) {
    return res.json({ success: true, isPlatformOwner: true, licenceRequired: false });
  }

  try {
    if (!req.user.licenceId) {
      return res.status(403).json({ error: 'No licence associated', code: 'NO_LICENCE' });
    }

    const licence = await Licence.findById(req.user.licenceId);
    if (!licence) return res.status(404).json({ error: 'Licence not found' });

    const now = new Date();
    const daysLeft = licence.expiryDate
      ? Math.max(0, Math.ceil((licence.expiryDate - now) / (1000 * 60 * 60 * 24)))
      : 0;

    res.json({
      success: true,
      status: licence.status,
      expiryDate: licence.expiryDate,
      daysLeft,
      isExpired: licence.isExpired(),
      isExpiringSoon: licence.isExpiringSoon(),
      companyName: licence.companyName
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── GET /api/licence/list  (Platform owner only) ─────────────────────────────
router.get('/list', protect, platformOwnerOnly, async (req, res) => {
  try {
    const licences = await Licence.find().sort({ createdAt: -1 });
    const now = new Date();
    res.json({
      success: true,
      licences: licences.map(l => ({
        _id: l._id,
        companyName: l.companyName,
        mobileNumber: l.mobileNumber,
        email: l.email,
        adminMobile: l.adminMobile,
        validityDays: l.validityDays,
        amount: l.amount,
        notes: l.notes,
        status: l.status,
        startDate: l.startDate,
        expiryDate: l.expiryDate,
        daysLeft: l.expiryDate ? Math.max(0, Math.ceil((l.expiryDate - now) / (1000 * 60 * 60 * 24))) : null,
        renewalCount: l.renewalCount,
        lastRenewalDate: l.lastRenewalDate,
        createdAt: l.createdAt,
        licenceToken: l.licenceToken
      }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── PUT /api/licence/revoke/:id  (Platform owner only) ──────────────────────
router.put('/revoke/:id', protect, platformOwnerOnly, async (req, res) => {
  try {
    const licence = await Licence.findByIdAndUpdate(
      req.params.id, { status: 'revoked' }, { new: true }
    );
    if (!licence) return res.status(404).json({ error: 'Licence not found' });
    res.json({ success: true, message: 'Licence revoked' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// --- PUT /api/licence/status/:id  (Platform owner only) ----------------------
router.put('/status/:id', protect, platformOwnerOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ['pending_activation', 'active', 'expired', 'revoked'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const licence = await Licence.findByIdAndUpdate(
      req.params.id, { status }, { new: true }
    );
    if (!licence) return res.status(404).json({ error: 'Licence not found' });
    res.json({ success: true, message: 'Licence status updated', licence });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;

