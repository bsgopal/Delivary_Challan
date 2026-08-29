const mongoose = require('mongoose');

const barcodeSchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  barcodeNumber: { type: String, required: true, unique: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  productName: String,
  challanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Challan', default: null },
  challanNumber: String,
  packagingType: { type: String, default: 'piece' },
  quantity: { type: Number, default: 0 },
  piecesPerPocket: { type: Number, default: 100 },
  pocketsPerBulk: { type: Number, default: 100 },
  breakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
  totalPieces: { type: Number, default: 0 },
  receivedCount: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'partially_received', 'received'], default: 'pending' },
  category: { type: String, default: '' }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

module.exports = mongoose.model('Barcode', barcodeSchema);
