const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Settings = require('../models/Settings');
const { protect, requireLicence } = require('../middleware/auth');
const { performBackup, performRestore,createBackupBuffer } = require('../utils/backup');

// System licence ObjectId for platform owner
const SYSTEM_LICENCE_ID = new mongoose.Types.ObjectId('000000000000000000000000');

const getDefaultSettings = () => ({
  companyInfo: {
    name: 'Platform Owner',
    address: 'System Admin',
    phone: '',
    email: '',
    gst: ''
  },
  challanNumberConfig: { prefix: 'CH', suffix: '', nextNumber: 1, padLength: 5, separator: '-' },
  invoiceNumberConfig: { prefix: 'INV', suffix: '', nextNumber: 1, padLength: 5, separator: '-' },
  quotationNumberConfig: { prefix: 'QT', suffix: '', nextNumber: 1, padLength: 5, separator: '-' },
  barcodeConfig: {}
});

// GET /api/settings
router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;
    if (!searchId) return res.status(400).json({ error: 'Licence ID is required' });

    let settings;
    try {
      // Attempt to find or create atomically
      settings = await Settings.findOneAndUpdate(
        { licenceId: searchId },
        // Ensure company name is set if creating for the first time
        { $setOnInsert: { licenceId: searchId, 'companyInfo.name': req.isPlatformOwner ? 'System Admin' : (req.user?.name || 'Company') } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
    } catch (dbErr) {
      // If a duplicate key error occurs (code 11000), it means another request 
      // just created it. Simply fetch it.
      if (dbErr.code === 11000) {
        settings = await Settings.findOne({ licenceId: searchId });
      } else {
        throw dbErr;
      }
    }

    if (!settings) return res.status(404).json({ error: 'Settings could not be initialized' });

    console.log('[settings:GET] Settings retrieved successfully');
    res.json({ success: true, settings });
  } catch (err) { 
    console.error('[settings:GET] Error:', err.message);
    res.status(500).json({ error: err.message }); 
  }
});

// PUT /api/settings
router.put('/', protect, requireLicence, async (req, res) => {
  try {
    console.log('[settings:PUT] Updating settings, isPlatformOwner:', req.isPlatformOwner);
    const { challanNumberConfig, invoiceNumberConfig, quotationNumberConfig, barcodeConfig, companyInfo, autoBackup } = req.body;
    const update = {};
    const flatten = (obj, prefix) => {
      if (!obj) return;
      Object.keys(obj).forEach(k => { update[`${prefix}.${k}`] = obj[k]; });
    };
    if (challanNumberConfig) flatten(challanNumberConfig, 'challanNumberConfig');
    if (invoiceNumberConfig) flatten(invoiceNumberConfig, 'invoiceNumberConfig');
    if (quotationNumberConfig) flatten(quotationNumberConfig, 'quotationNumberConfig');
    if (barcodeConfig) flatten(barcodeConfig, 'barcodeConfig');
    if (companyInfo) flatten(companyInfo, 'companyInfo');
    if (autoBackup) flatten(autoBackup, 'autoBackup');

    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;
    const query = { licenceId: searchId };

    const settings = await Settings.findOneAndUpdate(
      query,
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    
    if (!settings) return res.status(404).json({ error: 'Settings could not be updated' });
    console.log('[settings:PUT] Settings updated successfully');
    res.json({ success: true, settings });
  } catch (err) { 
    console.error('[settings:PUT] Error:', err.message);
    res.status(500).json({ error: err.message }); 
  }
});

// POST /api/settings/reset
router.post('/reset', protect, requireLicence, async (req, res) => {
  try {
    console.log('[settings:RESET] Resetting settings, isPlatformOwner:', req.isPlatformOwner);
    
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;
    const query = { licenceId: searchId };

    await Settings.findOneAndDelete(query);
    const newSettings = await Settings.create({ licenceId: searchId });
    console.log('[settings:RESET] Settings reset to defaults');
    res.json({ success: true, settings: newSettings, message: 'Settings reset to defaults' });
  } catch (err) { 
    console.error('[settings:RESET] Error:', err.message);
    res.status(500).json({ error: err.message }); 
  }
});

// POST /api/settings/manual-backup
router.post('/manual-backup', protect, requireLicence, async (req, res) => {
  try {
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;
    const settings = await Settings.findOne({ licenceId: searchId });
    
    if (!settings || !settings.autoBackup || !settings.autoBackup.path) {
      return res.status(400).json({ success: false, error: 'Backup path not configured for this company' });
    }

    console.log(`[settings:BACKUP] Performing manual backup for licence ${searchId} to ${settings.autoBackup.path}`);
    const result = await performBackup(settings.autoBackup.path);
    
    settings.autoBackup.lastBackup = new Date();
    await settings.save();
    
    res.json({ success: true, message: 'Backup created successfully', path: result });
  } catch (err) {
    console.error('[settings:BACKUP] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST /api/settings/restore
router.post('/restore', protect, requireLicence, async (req, res) => {
  try {
    const { filePath } = req.body;
    if (!filePath) return res.status(400).json({ success: false, error: 'File path is required' });

    console.log(`[settings:RESTORE] Restoring database from: ${filePath}`);
    await performRestore(filePath);
    res.json({ success: true, message: 'Database restored successfully. Please restart the application.' });
  } catch (err) {
    console.error('[settings:RESTORE] Error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});


router.get('/download-backup', protect, requireLicence, async (req, res) => {
  try {
    const buffer = await createBackupBuffer();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename=db-backup-${timestamp}.zip`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
