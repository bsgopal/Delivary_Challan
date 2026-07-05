const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const PackagingCategory = require('../models/PackagingCategory');
const { protect, requireLicence } = require('../middleware/auth');

// System licence ObjectId for platform owner
const SYSTEM_LICENCE_ID = new mongoose.Types.ObjectId('000000000000000000000000');

// Helper to ensure base "Piece" exists
const seedBaseCategory = async (licenceId) => {
  const count = await PackagingCategory.countDocuments({ licenceId });
  if (count === 0) {
    await PackagingCategory.create({
      licenceId,
      id: 'piece',
      name: 'Piece',
      description: 'Individual piece (Base)',
      level: 1,
      conversionFactor: 1,
      isBase: true
    });
  }
};

router.get('/', protect, requireLicence, async (req, res) => {
  try {
    if (!req.licenceId) return res.status(400).json({ error: 'Licence ID is required' });
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;

    await seedBaseCategory(searchId);
    const categories = await PackagingCategory.find({ licenceId: searchId }).sort({ level: 1 });

    res.json({ success: true, categories });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

router.post('/', protect, requireLicence, async (req, res) => {
  const { name, description, level, conversionFactor, parentCategory } = req.body;
  if (!name || !level || !conversionFactor) return res.status(400).json({ error: 'Name, level, and conversion factor required' });
  try {
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;
    const id = name.toLowerCase().replace(/\s+/g, '-');
    
    const category = await PackagingCategory.create({
      licenceId: searchId,
      id, name, description: description || '',
      level: parseInt(level),
      conversionFactor: parseInt(conversionFactor),
      parentCategory: parentCategory || null,
      isBase: parseInt(level) === 1
    });

    res.status(201).json({ success: true, category });
  } catch (err) { 
    if (err.code === 11000) return res.status(400).json({ error: 'Category already exists' });
    res.status(500).json({ error: err.message });
  }
});

router.put('/:categoryId', protect, requireLicence, async (req, res) => {
  try {
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;
    const { name, description, conversionFactor, parentCategory } = req.body;

    const category = await PackagingCategory.findOne({ _id: req.params.categoryId, licenceId: searchId });
    if (!category) return res.status(404).json({ error: 'Category not found' });
    if (category.isBase) return res.status(400).json({ error: 'Cannot edit base category' });
    
    if (name !== undefined) category.name = name;
    if (description !== undefined) category.description = description;
    if (conversionFactor !== undefined) category.conversionFactor = parseInt(conversionFactor);
    if (parentCategory !== undefined) category.parentCategory = parentCategory;

    await category.save();
    console.log('[packagingCategories:PUT] Category updated successfully:', req.params.categoryId);
    res.json({ success: true, category });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

router.delete('/:categoryId', protect, requireLicence, async (req, res) => {
  try {
    const searchId = req.isPlatformOwner ? SYSTEM_LICENCE_ID : req.licenceId;

    const category = await PackagingCategory.findOne({ _id: req.params.categoryId, licenceId: searchId });
    if (!category) return res.status(404).json({ error: 'Category not found' });
    if (category.isBase) return res.status(400).json({ error: 'Cannot delete base category' });

    const hasDependents = await PackagingCategory.exists({ parentCategory: req.params.categoryId, licenceId: searchId });
    if (hasDependents) {
      return res.status(400).json({ error: 'Cannot delete category that has dependents' });
    }
    
    await PackagingCategory.deleteOne({ _id: category._id });
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { 
    res.status(500).json({ error: err.message }); 
  }
});

module.exports = router;
