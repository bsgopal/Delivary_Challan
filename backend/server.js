require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Security middleware ──────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false })); // CSP disabled for Electron compatibility
app.use(cors({ origin: '*', credentials: true }));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting on auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { error: 'Too many requests, please try again later' }
});

// ─── Mongoose global plugin: expose _id as id in all JSON responses ──────────
mongoose.plugin((schema) => {
  schema.set('toJSON', {
    virtuals: true,
    transform: (doc, ret) => {
      if (ret._id) ret.id = ret._id.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  });
  schema.set('toObject', {
    virtuals: true,
    transform: (doc, ret) => {
      if (ret._id) ret.id = ret._id.toString();
      return ret;
    }
  });
});

// ─── MongoDB Connection ───────────────────────────────────────────────────────
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/delivery_challan';

mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
})
.then(() => console.log('[db] MongoDB connected:', MONGODB_URI))
.catch(err => {
  console.error('[db] MongoDB connection error:', err.message);
  console.error('[db] Make sure MongoDB is running locally on port 27017');
  process.exit(1);
});

mongoose.connection.on('disconnected', () => console.warn('[db] MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('[db] MongoDB reconnected'));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/licence', require('./routes/licence'));
app.use('/api/challans', require('./routes/challans'));
app.use('/api/billings', require('./routes/billings'));
app.use('/api/vendors', require('./routes/vendors'));
app.use('/api/products', require('./routes/products'));
app.use('/api/quotations', require('./routes/quotations'));
app.use('/api/barcodes', require('./routes/barcodes'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/packaging-categories', require('./routes/packagingCategories'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/reports', require('./routes/reports'));

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

// ─── Serve React build (Electron / production) ────────────────────────────────
const frontendBuildDir = process.env.FRONTEND_BUILD_DIR
  || path.join(__dirname, '..', 'frontend', 'build');

const fs = require('fs');
if (fs.existsSync(frontendBuildDir)) {
  app.use(express.static(frontendBuildDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendBuildDir, 'index.html'));
  });
}

// ─── Licence expiry notification job ─────────────────────────────────────────
// Runs once at startup and then every 24 hours
async function runExpiryNotifications() {
  try {
    const Licence = require('./models/Licence');
    const { sendExpiryWarningEmail } = require('./utils/email');

    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Find licences expiring within 7 days that are still active
    const expiringLicences = await Licence.find({
      status: 'active',
      expiryDate: { $gte: now, $lte: sevenDaysLater }
    });

    for (const licence of expiringLicences) {
      const daysLeft = Math.ceil((licence.expiryDate - now) / (1000 * 60 * 60 * 24));
      try {
        await sendExpiryWarningEmail(licence.email, licence.companyName, daysLeft, licence.expiryDate);
        // Also notify platform owner
        await sendExpiryWarningEmail(process.env.PLATFORM_OWNER_EMAIL, `[${licence.companyName}]`, daysLeft, licence.expiryDate);
        console.log(`[expiry-notify] Sent warning to ${licence.email} – ${daysLeft} days left`);
      } catch (e) {
        console.error(`[expiry-notify] Failed for ${licence.email}:`, e.message);
      }
    }

    // Mark expired licences
    await Licence.updateMany(
      { status: 'active', expiryDate: { $lt: now } },
      { $set: { status: 'expired' } }
    );
  } catch (err) {
    console.error('[expiry-notify] Error:', err.message);
  }
}


// ─── Auto Backup Job ─────────────────────────────────────────────────────────
let isBackingUp = false;
async function runAutoBackup() {
  if (isBackingUp) return;
  isBackingUp = true;
  try {
    const Settings = require('./models/Settings');
    const { performBackup } = require('./utils/backup');

    // Find all settings where auto-backup is enabled to ensure all companies are backed up
    const allSettings = await Settings.find({ 'autoBackup.enabled': true });

    for (const settings of allSettings) {
      if (!settings.autoBackup || !settings.autoBackup.path) continue;

      const now = new Date();
      const lastBackup = settings.autoBackup.lastBackup || new Date(0);
      const diffMs = now - lastBackup;
      const freq = settings.autoBackup.frequency;

      let shouldBackup = false;
      if (freq === '1h' && diffMs >= 60 * 60 * 1000) shouldBackup = true;
      else if (freq === 'daily' && diffMs >= 24 * 60 * 60 * 1000) shouldBackup = true;
      else if (freq === 'weekly' && diffMs >= 7 * 24 * 60 * 60 * 1000) shouldBackup = true;

      if (shouldBackup) {
        try {
          console.log(`[backup] Starting scheduled ${freq} backup for licence ${settings.licenceId} to: ${settings.autoBackup.path}`);
          const result = await performBackup(settings.autoBackup.path);
          settings.autoBackup.lastBackup = new Date();
          await settings.save();
          console.log(`[backup] Backup successful: ${result}`);
        } catch (innerErr) {
          console.error(`[backup] Failed for licence ${settings.licenceId}:`, innerErr.message);
        }
      }
    }
  } catch (err) {
    console.error('[backup] Error:', err.message);
  } finally {
    isBackingUp = false;
  }
}

// Schedule daily notifications after DB connects
mongoose.connection.once('open', () => {
  console.log('[scheduler] Starting expiry notification scheduler');
  runExpiryNotifications();
  setInterval(runExpiryNotifications, 24 * 60 * 60 * 1000);

  console.log('[scheduler] Starting auto backup scheduler');
  runAutoBackup();
  // Check every hour to accommodate the "1h" frequency option
  setInterval(runAutoBackup, 60 * 60 * 1000);
});

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] Running on http://localhost:${PORT}`);
  console.log(`[server] Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
