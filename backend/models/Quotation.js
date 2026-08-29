const mongoose = require('mongoose');

const quotationItemSchema = new mongoose.Schema({
  productName: String,
  category: String,
  quantity: Number,
  packagingType: String,
  rate: Number,
  amount: Number
}, { toJSON: { virtuals: true }, toObject: { virtuals: true } });

const quotationSchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  quotationNumber: { type: String, required: true, unique: true },
  challanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Challan' },
  challanNumber: String,
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  vendorName: String,
  items: [quotationItemSchema],
  totalQuantity: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'billed', 'cancelled'], default: 'pending' }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

module.exports = mongoose.model('Quotation', quotationSchema);
