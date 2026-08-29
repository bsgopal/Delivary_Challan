const mongoose = require('mongoose');

const numberConfigSchema = new mongoose.Schema({
  prefix: { type: String, default: '' },
  suffix: { type: String, default: '' },
  nextNumber: { type: Number, default: 1 },
  padLength: { type: Number, default: 5 },
  separator: { type: String, default: '-' }
}, { _id: false });

const settingsSchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true, unique: true },
  companyInfo: {
    name: { type: String, default: '' },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    gst: { type: String, default: '' },
    tagline: { type: String, default: 'Garment Distribution System' }
  },
  challanNumberConfig: {
    type: numberConfigSchema,
    default: () => ({ prefix: 'CH', suffix: '', nextNumber: 1, padLength: 5, separator: '-' })
  },
  invoiceNumberConfig: {
    type: numberConfigSchema,
    default: () => ({ prefix: 'INV', suffix: '', nextNumber: 1, padLength: 5, separator: '-' })
  },
  quotationNumberConfig: {
    type: numberConfigSchema,
    default: () => ({ prefix: 'QT', suffix: '', nextNumber: 1, padLength: 5, separator: '-' })
  },
  barcodeConfig: {
    type: numberConfigSchema,
    default: () => ({ prefix: 'BC', suffix: '', nextNumber: 1, padLength: 8, separator: '-' })
  },
  autoBackup: {
    enabled: { type: Boolean, default: false },
    path: { type: String, default: '' },
    frequency: { type: String, enum: ['1h', 'daily', 'weekly'], default: 'daily' },
    lastBackup: { type: Date }
  },
  stockConfig: {
    skuPrefix:    { type: String, default: 'RG' },
    skuMode:      { type: String, enum: ['piece', 'bulk'], default: 'piece' },
    bulkSize:     { type: Number, default: 12 },
    skuPadLength: { type: Number, default: 4 },
    skuNextNumber:{ type: Number, default: 1 }
  }
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
