const mongoose = require('mongoose');

const licenceSchema = new mongoose.Schema({
  companyName: { type: String, trim: true, default: '' },
  mobileNumber: { type: String, trim: true, default: '' },
  email: { type: String, trim: true, lowercase: true, default: '' },
  adminMobile: { type: String, trim: true, default: '' },
  adminPasswordHash: { type: String, default: '' },

  validityDays: { type: Number, default: 0 },
  startDate: { type: Date, default: null },
  expiryDate: { type: Date, default: null },

  status: {
    type: String,
    enum: ['pending_activation', 'active', 'expired', 'revoked'],
    default: 'active'
  },

  amount: { type: Number, default: 0 },
  notes: { type: String, default: '' },

  licenceToken: { type: String, unique: true, sparse: true, default: '' },

  renewalCount: { type: Number, default: 0 },
  lastRenewalDate: { type: Date, default: null },

  activationOtp: { type: String, default: null },
  activationOtpExpiry: { type: Date, default: null },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

licenceSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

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
