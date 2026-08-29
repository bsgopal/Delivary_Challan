const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema({
  productName: { type: String, required: true },
  category: { type: String, default: '' },
  quantity: { type: Number, required: true },
  packagingType: { type: String, default: 'piece' },
  rate: { type: Number, default: 0 },
  amount: { type: Number, default: 0 }
}, { _id: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

const returnHistorySchema = new mongoose.Schema({
  returnStatus: String,
  returnedQuantity: Number,
  collectedThisSession: Number,
  collectionDate: Date,
  notes: String,
  updatedAt: Date,
  originalReturnDate: Date,
  isLate: Boolean
});

const challanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  challanNumber: { type: String, required: true, unique: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
  vendorName: String,
  vendorMobile: String,
  gstNumber: String,
  address: String,
  items: [itemSchema],
  totalQuantity: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  remarks: { type: String, default: '' },
  returnDate: Date,
  status: { type: String, enum: ['active', 'closed'], default: 'active' },
  returnStatus: {
    type: String,
    enum: ['not_returned', 'partially_returned', 'fully_returned'],
    default: 'not_returned'
  },
  returnedQuantity: { type: Number, default: 0 },
  returnNotes: { type: String, default: '' },
  lastReturnedAt: Date,
  lastUpdated: Date,
  returnHistory: [returnHistorySchema]
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

module.exports = mongoose.model('Challan', challanSchema);
