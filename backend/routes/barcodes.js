const express = require('express');
const router = express.Router();
const Barcode = require('../models/Barcode');
const { protect, requireLicence } = require('../middleware/auth');
const { generateBarcodeNumber } = require('../utils/generateNumbers');

router.post('/', protect, requireLicence, async (req, res) => {
  const { productId, productName, challanId, quantity, packagingType, piecesPerPocket, pocketsPerBulk } = req.body;
  if (!productId || !quantity || !packagingType) return res.status(400).json({ error: 'Product, quantity, and packaging type required' });
  try {
    let totalPieces = quantity;
    const breakdown = {};
    if (packagingType === 'bulk') {
      breakdown.bulks = quantity;
      breakdown.pockets = quantity * (pocketsPerBulk || 100);
      breakdown.pieces = breakdown.pockets * (piecesPerPocket || 100);
      totalPieces = breakdown.pieces;
    } else if (packagingType === 'pocket') {
      breakdown.pockets = quantity;
      breakdown.pieces = quantity * (piecesPerPocket || 100);
      totalPieces = breakdown.pieces;
    } else {
      breakdown.pieces = quantity;
    }
    const barcodeNumber = await generateBarcodeNumber(req.licenceId);
    const barcode = await Barcode.create({
      licenceId: req.licenceId, barcodeNumber, productId, productName, challanId,
      packagingType, quantity, piecesPerPocket: piecesPerPocket || 100,
      pocketsPerBulk: pocketsPerBulk || 100, breakdown, totalPieces, status: 'pending'
    });
    res.status(201).json({ success: true, barcode });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const { challanId, status } = req.query;
    const filter = { licenceId: req.licenceId };
    if (challanId) filter.challanId = challanId;
    if (status) filter.status = status;
    const barcodes = await Barcode.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, barcodes });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/search/:query', protect, requireLicence, async (req, res) => {
  try {
    const q = req.params.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const results = await Barcode.find({
      licenceId: req.licenceId,
      $or: [{ barcodeNumber: { $regex: q, $options: 'i' } }, { productName: { $regex: q, $options: 'i' } }]
    });
    res.json({ success: true, results });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:barcodeId', protect, requireLicence, async (req, res) => {
  try {
    const barcode = await Barcode.findOne({ _id: req.params.barcodeId, licenceId: req.licenceId });
    if (!barcode) return res.status(404).json({ error: 'Barcode not found' });
    res.json({ success: true, barcode });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:barcodeId/scan', protect, requireLicence, async (req, res) => {
  const { receivedQuantity, packagingType } = req.body;
  if (!receivedQuantity || !packagingType) return res.status(400).json({ error: 'Received quantity and packaging type required' });
  try {
    const barcode = await Barcode.findOne({ _id: req.params.barcodeId, licenceId: req.licenceId });
    if (!barcode) return res.status(404).json({ error: 'Barcode not found' });
    let receivedPieces = receivedQuantity;
    if (packagingType === 'bulk') receivedPieces = receivedQuantity * barcode.pocketsPerBulk * barcode.piecesPerPocket;
    else if (packagingType === 'pocket') receivedPieces = receivedQuantity * barcode.piecesPerPocket;
    barcode.receivedCount += receivedPieces;
    if (barcode.receivedCount >= barcode.totalPieces) barcode.status = 'received';
    else if (barcode.receivedCount > 0) barcode.status = 'partially_received';
    await barcode.save();
    res.json({ success: true, barcode, message: `Received ${receivedPieces} pieces (${barcode.receivedCount}/${barcode.totalPieces})` });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
