const mongoose = require('mongoose');

const billingItemSchema = new mongoose.Schema({
  productName: String,
  category: String,
  quantity: Number,
  packagingType: String,
  rate: Number,
  amount: Number
});

const paymentHistorySchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  paymentMode: { type: String, required: true },
  date: { type: Date, default: Date.now },
  notes: String
});

const billingSchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  invoiceNumber: { type: String, required: true, unique: true },
  quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', default: null },
  quotationNumber: { type: String, default: null },
  challanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Challan' },
  challanNumber: String,
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  vendorName: String,
  items: [billingItemSchema],
  subtotal: { type: Number, default: 0 },
  gst: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },
  paymentMode: { type: String, default: '' },
  notes: { type: String, default: '' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'partial'], default: 'pending' },
  paymentHistory: [paymentHistorySchema]
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

module.exports = mongoose.model('Billing', billingSchema);
