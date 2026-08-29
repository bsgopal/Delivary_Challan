const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  productName: { type: String, required: true, trim: true },
  category: { type: String, default: '' },
  description: { type: String, default: '' },
  defaultRate: { type: Number, default: 0 }
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

productSchema.index({ licenceId: 1, productName: 1 }, { unique: true });

module.exports = mongoose.model('Product', productSchema);
