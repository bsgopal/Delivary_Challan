const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const SECRET = process.env.LICENSE_SECRET || 'TextilePOS_Enterprise_SAP_Level_License_Secure_Key_2026';
const SALT = 'TextilePOS_Salt_2026';
const KEY = crypto.scryptSync(SECRET, SALT, 32);

function encryptLicence(payload) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
  let encrypted = cipher.update(JSON.stringify(payload), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decryptLicence(licenseKey) {
  const parts = licenseKey.trim().split(':');
  if (parts.length !== 2) throw new Error('Invalid license key format');
  const iv = Buffer.from(parts[0], 'hex');
  const encrypted = parts[1];
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return JSON.parse(decrypted);
}

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function calcExpiryDate(validityDays) {
  const d = new Date();
  d.setDate(d.getDate() + parseInt(validityDays));
  return d;
}

module.exports = { encryptLicence, decryptLicence, generateOTP, calcExpiryDate };
