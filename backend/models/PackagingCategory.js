const mongoose = require('mongoose');

const packagingCategorySchema = new mongoose.Schema({
  licenceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Licence', required: true },
  id: { type: String, required: true }, // The slug ID (e.g., 'piece', 'box')
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  level: { type: Number, required: true },
  conversionFactor: { type: Number, required: true },
  parentCategory: { type: String, default: null },
  isBase: { type: Boolean, default: false }
}, { timestamps: true });

// Uniqueness per licence
packagingCategorySchema.index({ licenceId: 1, id: 1 }, { unique: true });
packagingCategorySchema.index({ licenceId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('PackagingCategory', packagingCategorySchema);