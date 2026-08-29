require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many requests, please try again later' }
});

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

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/delivery_challan';

mongoose.connection.on('disconnected', () => console.warn('[db] MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('[db] MongoDB reconnected'));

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
app.use('/api/stock',   require('./routes/stock'));


app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString()
  });
});

app.post('/api/admin/migrate-history', (req, res) => {
  res.json({ success: true, message: 'Return history is up to date' });
});

const frontendBuildDir = process.env.FRONTEND_BUILD_DIR
  || path.join(__dirname, '..', 'frontend', 'build');

if (fs.existsSync(frontendBuildDir)) {
  app.use(express.static(frontendBuildDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendBuildDir, 'index.html'));
  });
}

async function runExpiryNotifications() {
  try {
    const Licence = require('./models/Licence');
    const { sendExpiryWarningEmail } = require('./utils/email');

    const now = new Date();
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const expiringLicences = await Licence.find({
      status: 'active',
      expiryDate: { $gte: now, $lte: sevenDaysLater }
    });

    for (const licence of expiringLicences) {
      const daysLeft = Math.ceil((licence.expiryDate - now) / (1000 * 60 * 60 * 24));
      try {
        await sendExpiryWarningEmail(licence.email, licence.companyName, daysLeft, licence.expiryDate);
        await sendExpiryWarningEmail(process.env.PLATFORM_OWNER_EMAIL, `[${licence.companyName}]`, daysLeft, licence.expiryDate);
        console.log(`[expiry-notify] Sent warning to ${licence.email} – ${daysLeft} days left`);
      } catch (e) {
        console.error(`[expiry-notify] Failed for ${licence.email}:`, e.message);
      }
    }

    await Licence.updateMany(
      { status: 'active', expiryDate: { $lt: now } },
      { $set: { status: 'expired' } }
    );
  } catch (err) {
    console.error('[expiry-notify] Error:', err.message);
  }
}

let isBackingUp = false;
async function runAutoBackup() {
  if (isBackingUp) return;
  isBackingUp = true;
  try {
    const Settings = require('./models/Settings');
    const { performBackup } = require('./utils/backup');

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

function initScheduler() {
  console.log('[scheduler] Starting scheduled jobs');
  runExpiryNotifications();
  setInterval(runExpiryNotifications, 24 * 60 * 60 * 1000);

  runAutoBackup();
  setInterval(runAutoBackup, 60 * 60 * 1000);
}

async function startServer(port) {
  const listenPort = port || PORT;
  
  const serverPromise = new Promise((resolve, reject) => {
    const s = app.listen(listenPort, '0.0.0.0', () => {
      console.log(`[server] Running on http://localhost:${listenPort}`);
      console.log(`[server] Environment: ${process.env.NODE_ENV || 'development'}`);
      resolve(s);
    });
    s.on('error', (err) => {
      console.error('[server] Express listen error:', err);
      reject(err);
    });
  });

  // Connect to MongoDB asynchronously without blocking server startup
  mongoose.connect(MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  }).then(() => {
    console.log('[db] MongoDB connected:', MONGODB_URI);
    initScheduler();
  }).catch(err => {
    console.error('[db] MongoDB connection error:', err.message);
  });

  return serverPromise;
}

if (!process.env.ELECTRON_RUN) {
  startServer(PORT).catch(err => {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  });
}

module.exports = { app, startServer };
