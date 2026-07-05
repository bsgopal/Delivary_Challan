const mongoose = require('mongoose');

const licenceSchema = new mongoose.Schema({
  // Company / user details entered at licence generation time
  companyName: { type: String, required: true, trim: true },
  mobileNumber: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  adminMobile: { type: String, required: true, trim: true },
  // Password is stored hashed (used to create user on first activation)
  adminPasswordHash: { type: String, required: true },

  // Licence validity
  validityDays: { type: Number, required: true },  // total days
  startDate: { type: Date, default: null },         // set when user first activates
  expiryDate: { type: Date, default: null },        // startDate + validityDays

  // Status
  status: {
    type: String,
    enum: ['pending_activation', 'active', 'expired', 'revoked'],
    default: 'pending_activation'
  },

  // Financial tracking (for platform owner records)
  amount: { type: Number, default: 0 },
  notes: { type: String, default: '' },

  // The encrypted token string (what gets sent to the user)
  licenceToken: { type: String, required: true, unique: true },

  // Renewal tracking
  renewalCount: { type: Number, default: 0 },
  lastRenewalDate: { type: Date, default: null },

  // OTP for licence activation / renewal
  activationOtp: { type: String, default: null },
  activationOtpExpiry: { type: Date, default: null },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

licenceSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// Check if licence is within the 7-day expiry warning window
licenceSchema.methods.isExpiringSoon = function () {
  if (!this.expiryDate) return false;
  const now = new Date();
  const daysLeft = Math.ceil((this.expiryDate - now) / (1000 * 60 * 60 * 24));
  return daysLeft >= 0 && daysLeft <= 7;
};

licenceSchema.methods.isExpired = function () {
  if (!this.expiryDate) return false;
  return new Date() > this.expiryDate;
};

module.exports = mongoose.model('Licence', licenceSchema);
