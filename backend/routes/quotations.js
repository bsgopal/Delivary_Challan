const express = require('express');
const router = express.Router();
const Quotation = require('../models/Quotation');
const Challan = require('../models/Challan');
const { protect, requireLicence } = require('../middleware/auth');
const { generateQuotationNumber } = require('../utils/generateNumbers');

// POST /api/quotations  (from challan number)
router.post('/', protect, requireLicence, async (req, res) => {
  const { challanNumber, notes } = req.body;
  if (!challanNumber) return res.status(400).json({ error: 'Challan number required' });
  try {
    const challan = await Challan.findOne({ challanNumber, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found with this number' });

    const existing = await Quotation.findOne({ challanId: challan._id, licenceId: req.licenceId });
    if (existing) return res.status(400).json({ error: 'Quotation already exists for this challan', quotation: existing });

    const quotationNumber = await generateQuotationNumber(req.licenceId);
    const quotation = await Quotation.create({
      licenceId: req.licenceId,
      quotationNumber,
      challanId: challan._id,
      challanNumber: challan.challanNumber,
      vendorId: challan.vendorId,
      vendorName: challan.vendorName,
      items: challan.items.map(i => ({ productName: i.productName, category: i.category, quantity: i.quantity, packagingType: i.packagingType, rate: i.rate, amount: i.amount })),
      totalQuantity: challan.totalQuantity,
      totalAmount: challan.totalAmount,
      notes: notes || challan.remarks || '',
      status: 'pending'
    });
    res.status(201).json({ success: true, quotation });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/quotations/from-challan/:challanId
router.post('/from-challan/:challanId', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOne({ _id: req.params.challanId, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    const quotationNumber = await generateQuotationNumber(req.licenceId);
    const quotation = await Quotation.create({
      licenceId: req.licenceId,
      quotationNumber,
      challanId: challan._id,
      challanNumber: challan.challanNumber,
      vendorId: challan.vendorId,
      vendorName: challan.vendorName,
      items: challan.items,
      totalQuantity: challan.totalQuantity,
      totalAmount: challan.totalAmount,
      notes: req.body?.notes || challan.remarks,
      status: 'pending'
    });
    res.status(201).json({ success: true, quotation });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/quotations
router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const quotations = await Quotation.find({ licenceId: req.licenceId }).sort({ createdAt: -1 });
    res.json({ success: true, quotations });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/quotations/by-challan/:challanNumber
router.get('/by-challan/:challanNumber', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOne({ challanNumber: req.params.challanNumber, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    const quotation = await Quotation.findOne({ challanId: challan._id, licenceId: req.licenceId });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found for this challan' });
    res.json({ success: true, quotation, challan });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/quotations/:quotationId
router.get('/:quotationId', protect, requireLicence, async (req, res) => {
  try {
    const quotation = await Quotation.findOne({ _id: req.params.quotationId, licenceId: req.licenceId });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });
    res.json({ success: true, quotation });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/quotations/:quotationId
router.delete('/:quotationId', protect, requireLicence, async (req, res) => {
  try {
    const quotation = await Quotation.findOneAndDelete({ _id: req.params.quotationId, licenceId: req.licenceId });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });
    res.json({ success: true, message: 'Quotation deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
