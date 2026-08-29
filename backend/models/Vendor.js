const mongoose = require('mongoose');

const vendorSchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  vendorName: { type: String, required: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  gstNumber: { type: String, default: '' },
  address: { type: String, default: '' },
  email: { type: String, default: '' }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

module.exports = mongoose.model('Vendor', vendorSchema);
