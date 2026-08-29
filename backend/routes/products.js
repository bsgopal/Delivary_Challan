const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const PackagingCategory = require('../models/PackagingCategory');
const { protect, requireLicence } = require('../middleware/auth');

router.post('/', protect, requireLicence, async (req, res) => {
  let { productName, category, description, defaultRate } = req.body;
  if (!productName) return res.status(400).json({ error: 'Product name required' });
  try {
    const existing = await Product.findOne({
      licenceId: req.licenceId,
      productName: { $regex: new RegExp(`^${productName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
    });
    if (existing) return res.status(400).json({ error: 'Product with this name already exists' });

    if (category && /^[0-9a-fA-F]{24}$/.test(category)) {
      const foundCat = await PackagingCategory.findOne({ _id: category, licenceId: req.licenceId });
      if (foundCat) category = foundCat.name;
    }

    const product = await Product.create({ licenceId: req.licenceId, productName, category, description, defaultRate: parseFloat(defaultRate) || 0 });
    res.status(201).json({ success: true, product });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const products = await Product.find({ licenceId: req.licenceId }).sort({ productName: 1 });
    res.json({ success: true, products });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:productId', protect, requireLicence, async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.productId, licenceId: req.licenceId });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:productId', protect, requireLicence, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.category && /^[0-9a-fA-F]{24}$/.test(updateData.category)) {
      const foundCat = await PackagingCategory.findOne({ _id: updateData.category, licenceId: req.licenceId });
      if (foundCat) updateData.category = foundCat.name;
    }
    const product = await Product.findOneAndUpdate(
      { _id: req.params.productId, licenceId: req.licenceId },
      { $set: updateData }, { new: true }
    );
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:productId', protect, requireLicence, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.productId, licenceId: req.licenceId });
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
