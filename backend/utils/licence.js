const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';

/**
 * Get a 32-byte key from the LICENSE_SECRET env var
 */
function getDerivedKey() {
  return crypto.createHash('sha256').update(process.env.LICENSE_SECRET || 'default_secret').digest();
}

/**
 * Encrypt data into a licence token string
 * @param {Object} payload
 * @returns {string} base64-encoded token
 */
function encryptLicence(payload) {
  const key = getDerivedKey();
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const json = JSON.stringify(payload);
  const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  // Combine iv + encrypted, then base64
  const combined = Buffer.concat([iv, encrypted]);
  return combined.toString('base64');
}

/**
 * Decrypt a licence token string
 * @param {string} token
 * @returns {Object} payload
 */
function decryptLicence(token) {
  const key = getDerivedKey();
  const combined = Buffer.from(token, 'base64');
  const iv = combined.slice(0, 16);
  const encrypted = combined.slice(16);
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8'));
}

/**
 * Generate a 6-digit numeric OTP
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Calculate expiry date from today + days
 */
function calcExpiryDate(validityDays) {
  const d = new Date();
  d.setDate(d.getDate() + parseInt(validityDays));
  return d;
}

module.exports = { encryptLicence, decryptLicence, generateOTP, calcExpiryDate };
