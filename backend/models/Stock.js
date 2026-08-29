const mongoose = require('mongoose');

const stockEntrySchema = new mongoose.Schema({
  sku:         { type: String, required: true },
  mode:        { type: String, enum: ['piece', 'bulk'], default: 'piece' },
  qty:         { type: Number, default: 1 },   // pieces represented by this label
  barcodeText: { type: String, required: true }
}, { _id: false });

const stockItemSchema = new mongoose.Schema({
  productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  productName:  { type: String, default: '' },
  packagingType:{ type: String, default: 'piece' },
  category:     { type: String, default: '' },
  sentQty:      { type: Number, default: 0 },
  returnedQty:  { type: Number, default: 0 },
  stockEntries: [stockEntrySchema]
}, { _id: false });

const stockSchema = new mongoose.Schema({
  licenceId:       { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  challanId:       { type: mongoose.Schema.Types.ObjectId, ref: 'Challan', default: null },
  challanNumber:   { type: String, default: '' },
  vendorId:        { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
  vendorName:      { type: String, default: '' },
  items:           [stockItemSchema],
  totalReturnedQty:{ type: Number, default: 0 },
  totalLabels:     { type: Number, default: 0 },
  skuMode:         { type: String, enum: ['piece', 'bulk'], default: 'piece' },
  bulkSize:        { type: Number, default: 12 },
  status:          { type: String, enum: ['draft', 'confirmed'], default: 'confirmed' },
  notes:           { type: String, default: '' },
  confirmedAt:     { type: Date, default: Date.now }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

module.exports = mongoose.model('Stock', stockSchema);
