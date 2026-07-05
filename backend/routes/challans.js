const express = require('express');
const router = express.Router();
const Challan = require('../models/Challan');
const Barcode = require('../models/Barcode');
const { protect, requireLicence } = require('../middleware/auth');
const { generateChallanNumber, generateBarcodeNumber } = require('../utils/generateNumbers');

// POST /api/challans
router.post('/', protect, requireLicence, async (req, res) => {
  const { vendorId, vendorName, vendorMobile, gstNumber, address, items, remarks, returnDate } = req.body;
  if (!vendorId || !items || items.length === 0) return res.status(400).json({ error: 'Vendor and items required' });
  if (!returnDate) return res.status(400).json({ error: 'Return date is required' });

  try {
    const challanNumber = await generateChallanNumber(req.licenceId);
    const mappedItems = items.map(item => ({
      productName: item.productName,
      category: item.category || '',
      quantity: parseInt(item.quantity) || 0,
      packagingType: item.packagingType || 'piece',
      rate: parseFloat(item.rate) || 0,
      amount: (parseInt(item.quantity) || 0) * (parseFloat(item.rate) || 0)
    }));

    const challan = await Challan.create({
      userId: req.user._id,
      licenceId: req.licenceId,
      challanNumber,
      vendorId,
      vendorName,
      vendorMobile,
      gstNumber,
      address,
      items: mappedItems,
      totalQuantity: mappedItems.reduce((s, i) => s + i.quantity, 0),
      totalAmount: mappedItems.reduce((s, i) => s + i.amount, 0),
      remarks: remarks || '',
      returnDate: new Date(returnDate),
      status: 'active',
      returnStatus: 'not_returned',
      returnedQuantity: 0,
      returnHistory: []
    });

    // Auto-generate barcodes for each item
    for (const item of mappedItems) {
      const barcodeNumber = await generateBarcodeNumber(req.licenceId);
      await Barcode.create({
        licenceId: req.licenceId,
        barcodeNumber,
        challanId: challan._id,
        challanNumber: challan.challanNumber,
        productName: item.productName,
        category: item.category,
        quantity: item.quantity,
        packagingType: item.packagingType
      });
    }

    res.status(201).json({ success: true, challan });
  } catch (err) {
    console.error('[create challan]', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challans
router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const { status, vendorId } = req.query;
    const filter = { licenceId: req.licenceId };
    if (status) filter.status = status;
    if (vendorId) filter.vendorId = vendorId;

    const challans = await Challan.find(filter).sort({ createdAt: -1 });
    const today = new Date();
    const result = challans.map(c => {
      const obj = c.toJSON();
      const daysOverdue = c.returnDate && today > c.returnDate && c.returnStatus !== 'fully_returned'
        ? Math.floor((today - c.returnDate) / (1000 * 60 * 60 * 24)) : 0;
      return { ...obj, daysOverdue, isOverdue: daysOverdue > 0 };
    });
    res.json({ success: true, challans: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challans/overdue/list
router.get('/overdue/list', protect, requireLicence, async (req, res) => {
  try {
    const challans = await Challan.find({ licenceId: req.licenceId });
    const today = new Date();
    const overdue = challans
      .filter(c => {
        if (c.returnStatus === 'fully_returned' || c.status === 'closed') return false;
        return c.returnDate && today > c.returnDate;
      })
      .map(c => ({
        ...c.toJSON(),
        daysOverdue: Math.floor((today - c.returnDate) / (1000 * 60 * 60 * 24))
      }));
    res.json({ success: true, overdueChallans: overdue });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challans/return-status/all
router.get('/return-status/all', protect, requireLicence, async (req, res) => {
  try {
    const challans = await Challan.find({ licenceId: req.licenceId });
    const today = new Date();
    const withStatus = challans.map(c => {
      const daysOverdue = c.returnDate && today > c.returnDate
        ? Math.floor((today - c.returnDate) / (1000 * 60 * 60 * 24)) : 0;
      return { ...c.toJSON(), daysOverdue, isOverdue: daysOverdue > 0 };
    });
    res.json({
      success: true,
      summary: {
        notReturned: withStatus.filter(c => c.returnStatus === 'not_returned' && c.isOverdue).length,
        partiallyReturned: withStatus.filter(c => c.returnStatus === 'partially_returned').length,
        fullyReturned: withStatus.filter(c => c.returnStatus === 'fully_returned').length
      },
      overdue: withStatus.filter(c => c.returnStatus === 'not_returned' && c.isOverdue),
      partiallyReturned: withStatus.filter(c => c.returnStatus === 'partially_returned'),
      fullyReturned: withStatus.filter(c => c.returnStatus === 'fully_returned')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challans/detail/:challanId
router.get('/detail/:challanId', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOne({ _id: req.params.challanId, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    res.json({ success: true, challan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challans/by-number/:challanNumber
router.get('/by-number/:challanNumber', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOne({ challanNumber: req.params.challanNumber, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    res.json({ success: true, challan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/challans/:challanId/return-info
router.get('/:challanId/return-info', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOne({ _id: req.params.challanId, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    const today = new Date();
    const daysOverdue = challan.returnDate && today > challan.returnDate
      ? Math.floor((today - challan.returnDate) / (1000 * 60 * 60 * 24)) : 0;
    res.json({ success: true, challan: { ...challan.toJSON(), daysOverdue, isOverdue: daysOverdue > 0 } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/challans/:challanId/return-status
router.put('/:challanId/return-status', protect, requireLicence, async (req, res) => {
  const { returnStatus, returnedQuantity, returnNotes, collectedThisSession, collectionDate } = req.body;
  if (!returnStatus) return res.status(400).json({ error: 'returnStatus required' });

  try {
    const challan = await Challan.findOne({ _id: req.params.challanId, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });

    const updatedAt = new Date();
    const isLate = challan.returnDate
      ? (collectionDate ? new Date(collectionDate) : updatedAt) > new Date(challan.returnDate)
      : false;

    if (!Array.isArray(challan.returnHistory)) challan.returnHistory = [];
    const newReturnedQty = returnedQuantity !== undefined ? parseInt(returnedQuantity) : challan.returnedQuantity;

    challan.returnHistory.push({
      returnStatus,
      returnedQuantity: newReturnedQty,
      collectedThisSession: collectedThisSession !== undefined ? parseInt(collectedThisSession) : newReturnedQty,
      collectionDate: collectionDate ? new Date(collectionDate) : updatedAt,
      notes: returnNotes || '',
      updatedAt,
      originalReturnDate: challan.returnDate,
      isLate
    });

    challan.returnStatus = returnStatus;
    challan.returnedQuantity = newReturnedQty;
    challan.returnNotes = returnNotes || challan.returnNotes || '';
    challan.lastReturnedAt = collectionDate ? new Date(collectionDate) : updatedAt;
    challan.lastUpdated = updatedAt;
    if (returnStatus === 'fully_returned') challan.status = 'closed';

    await challan.save();
    res.json({ success: true, challan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/challans/:challanId
router.put('/:challanId', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOneAndUpdate(
      { _id: req.params.challanId, licenceId: req.licenceId },
      { $set: req.body },
      { new: true }
    );
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    res.json({ success: true, challan });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/challans/:challanId
router.delete('/:challanId', protect, requireLicence, async (req, res) => {
  try {
    const challan = await Challan.findOneAndDelete({ _id: req.params.challanId, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });
    res.json({ success: true, message: 'Challan deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
