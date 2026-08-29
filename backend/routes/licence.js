const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Licence = require('../models/Licence');
const User = require('../models/User');
const Settings = require('../models/Settings');
const { protect, platformOwnerOnly } = require('../middleware/auth');
const { decryptLicence, generateOTP, calcExpiryDate } = require('../utils/licence');
const { sendOTPEmail } = require('../utils/email');

function maskEmail(email) {
  if (!email || !email.includes('@')) return '***';
  const [local, domain] = email.split('@');
  return `${local[0]}***@${domain}`;
}

function extractField(payload, ...keys) {
  for (const key of keys) {
    if (payload[key] !== undefined && payload[key] !== null && payload[key] !== '') return payload[key];
  }
  return '';
}

function mapLicenceData(payload) {
  return {
    companyName: extractField(payload, 'name', 'companyName', 'pendingOwnerName', 'shopName'),
    adminName: extractField(payload, 'pendingOwnerName', 'ownerName', 'name'),
    mobileNumber: extractField(payload, 'contact', 'mobileNumber', 'mobile'),
    email: extractField(payload, 'email', 'pendingOwnerEmail', 'companyEmail'),
    adminMobile: extractField(payload, 'pendingOwnerMobile', 'adminMobile', 'ownerMobile'),
    adminPasswordHash: extractField(payload, 'pendingOwnerPassword', 'adminPassword', 'password'),
    validityDays: parseInt(extractField(payload, 'licenseDurationDays', 'validityDays', 'durationDays')) || 365,
    startDate: payload.licenseStart ? new Date(payload.licenseStart) : new Date(),
    expiryDate: payload.licenseEnd ? new Date(payload.licenseEnd) : calcExpiryDate(parseInt(extractField(payload, 'licenseDurationDays', 'validityDays', 'durationDays')) || 365),
    planTier: extractField(payload, 'planTier', 'tier', 'plan'),
    gstNumber: extractField(payload, 'gstNumber', 'gst', 'gstin'),
    address: extractField(payload, 'address', 'companyAddress'),
    amount: parseFloat(extractField(payload, 'amount', 'price')) || 0
  };
}

async function ensureActivationArtifacts({ licence, data, passwordHash }) {
  const adminMobile = data.adminMobile || data.mobileNumber || licence.adminMobile || licence.mobileNumber;
  const resolvedPasswordHash = passwordHash || licence.adminPasswordHash || await bcrypt.hash('servepro123', 12);

  if (!licence.adminPasswordHash && resolvedPasswordHash) {
    licence.adminPasswordHash = resolvedPasswordHash;
    await licence.save();
  }

  if (adminMobile) {
    const existingUser = await User.findOne({ mobileNumber: adminMobile });
    if (!existingUser) {
      await User.collection.insertOne({
        name: data.adminName || data.companyName || licence.companyName || 'Admin',
        mobileNumber: adminMobile,
        email: data.email || licence.email || '',
        password: resolvedPasswordHash,
        companyName: data.companyName || licence.companyName || '',
        role: 'admin',
        licenceId: licence._id,
        isActive: true,
        otp: null,
        otpExpiry: null,
        createdAt: new Date()
      });
      console.log('[licence/extract] missing user backfilled');
    } else {
      existingUser.licenceId = licence._id;
      existingUser.isActive = true;
      if (!existingUser.email && (data.email || licence.email)) {
        existingUser.email = data.email || licence.email;
      }
      if (!existingUser.companyName && (data.companyName || licence.companyName)) {
        existingUser.companyName = data.companyName || licence.companyName;
      }
      await existingUser.save();
      console.log('[licence/extract] existing user linked to licence');
    }
  } else {
    console.log('[licence/extract] no adminMobile, skipping user creation');
  }

  const existingSettings = await Settings.findOne({ licenceId: licence._id });
  if (!existingSettings) {
    await Settings.create({
      licenceId: licence._id,
      companyInfo: {
        name: data.companyName || licence.companyName || '',
        address: data.address || '',
        phone: data.mobileNumber || adminMobile || '',
        email: data.email || licence.email || '',
        gst: data.gstNumber || '',
        tagline: 'Garment Distribution System'
      }
    });
    console.log('[licence/extract] missing settings backfilled');
  }

  return { adminMobile, passwordHash: resolvedPasswordHash };
}

router.post('/preview', async (req, res) => {
  const { licenceToken } = req.body;
  if (!licenceToken) return res.status(400).json({ error: 'Licence token required' });

  const cleanToken = licenceToken.trim().replace(/\s+/g, '');

  try {
    const payload = decryptLicence(cleanToken);
    const existing = await Licence.findOne({ licenceToken: cleanToken });
    res.json({
      success: true,
      alreadyActivated: !!existing,
      details: {
        name: extractField(payload, 'name', 'companyName', 'pendingOwnerName', 'shopName'),
        pendingOwnerName: extractField(payload, 'pendingOwnerName', 'name', 'ownerName'),
        pendingOwnerEmail: extractField(payload, 'pendingOwnerEmail', 'email', 'ownerEmail'),
        pendingOwnerMobile: extractField(payload, 'pendingOwnerMobile', 'adminMobile', 'ownerMobile'),
        pendingOwnerRole: extractField(payload, 'pendingOwnerRole', 'role'),
        planTier: extractField(payload, 'planTier', 'tier', 'plan'),
        gstNumber: extractField(payload, 'gstNumber', 'gst', 'gstin'),
        address: extractField(payload, 'address', 'companyAddress'),
        contact: extractField(payload, 'contact', 'mobileNumber', 'mobile'),
        licenseStart: payload.licenseStart,
        licenseEnd: payload.licenseEnd
      }
    });
  } catch (err) {
    res.status(400).json({ error: 'Invalid licence token' });
  }
});

router.post('/extract', async (req, res) => {
  const { licenceToken } = req.body;
  if (!licenceToken) return res.status(400).json({ error: 'Licence token required' });

  const cleanToken = licenceToken.trim().replace(/\s+/g, '');
  console.log('[licence/extract] token length:', cleanToken.length);

  try {
    const payload = decryptLicence(cleanToken);
    console.log('[licence/extract] decrypted payload:', JSON.stringify(payload, null, 2));

    const existing = await Licence.findOne({ licenceToken: cleanToken });
    if (existing) {
      console.log('[licence/extract] already activated:', existing._id);
      const data = mapLicenceData(payload);
      const { adminMobile } = await ensureActivationArtifacts({
        licence: existing,
        data,
        passwordHash: existing.adminPasswordHash
      });
      return res.json({
        success: true,
        alreadyActivated: true,
        message: 'Licence was already activated. Admin user and settings have been verified.',
        companyName: existing.companyName || payload.name || '',
        status: existing.status,
        expiryDate: existing.expiryDate,
        adminMobile
      });
    }

    const data = mapLicenceData(payload);
    console.log('[licence/extract] mapped data:', JSON.stringify(data, null, 2));

    const passwordHash = data.adminPasswordHash
      ? data.adminPasswordHash
      : await bcrypt.hash('servepro123', 12);

    const startDate = data.startDate;
    const expiryDate = data.expiryDate;

    console.log('[licence/extract] attempting Licence.create...');
    const licence = await Licence.create({
      companyName: data.companyName || 'Company',
      mobileNumber: data.mobileNumber,
      email: data.email,
      adminMobile: data.adminMobile,
      adminPasswordHash: passwordHash,
      validityDays: data.validityDays || 365,
      startDate: startDate,
      expiryDate: expiryDate,
      status: 'active',
      amount: data.amount,
      notes: '',
      licenceToken: cleanToken,
      renewalCount: 0
    });
    console.log('[licence/extract] Licence created:', licence._id);

    const { adminMobile } = await ensureActivationArtifacts({
      licence,
      data,
      passwordHash
    });

    console.log('[licence/extract] activation complete for:', data.companyName);
    res.status(201).json({
      success: true,
      message: 'Licence activated successfully',
      companyName: data.companyName,
      adminMobile,
      email: data.email,
      expiryDate,
      validityDays: data.validityDays,
      planTier: data.planTier,
      licenceId: licence._id
    });
  } catch (err) {
    console.error('[licence/extract]', err.message);
    res.status(400).json({ error: 'Invalid or corrupted licence token. Please check and try again.' });
  }
});

router.post('/activate/request-otp', async (req, res) => {
  const { licenceToken } = req.body;
  if (!licenceToken) return res.status(400).json({ error: 'Licence token required' });

  const cleanToken = licenceToken.trim().replace(/\s+/g, '');

  try {
    try { decryptLicence(cleanToken); }
    catch (decryptErr) {
      return res.status(400).json({ error: 'Invalid licence token' });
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
      return res.status(500).json({ error: 'Failed to send OTP email.' });
    }

    res.json({
      success: true,
      message: `OTP sent to ${maskEmail(licence.email)}`,
      isRenewal,
      companyName: licence.companyName
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/activate', async (req, res) => {
  const { licenceToken, otp } = req.body;
  if (!licenceToken || !otp) return res.status(400).json({ error: 'Licence token and OTP required' });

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
      const existingUser = await User.findOne({ mobileNumber: licence.adminMobile });
      if (!existingUser) {
        await User.collection.insertOne({
          name: licence.companyName,
          mobileNumber: licence.adminMobile || licence.mobileNumber,
          email: licence.email,
          password: licence.adminPasswordHash || (await bcrypt.hash('servepro123', 12)),
          companyName: licence.companyName,
          role: 'admin',
          licenceId: licence._id,
          isActive: true,
          otp: null,
          otpExpiry: null,
          createdAt: new Date()
        });
      } else {
        existingUser.licenceId = licence._id;
        await existingUser.save();
      }

      const existingSettings = await Settings.findOne({ licenceId: licence._id });
      if (!existingSettings) {
        await Settings.create({ licenceId: licence._id, companyInfo: { name: licence.companyName } });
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
    res.status(500).json({ error: 'Activation failed. Please try again.' });
  }
});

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
