const express = require('express');
const router = express.Router();
const Billing = require('../models/Billing');
const Challan = require('../models/Challan');
const Quotation = require('../models/Quotation');
const { protect, requireLicence } = require('../middleware/auth');
const { generateInvoiceNumber } = require('../utils/generateNumbers');

// POST /api/billings/from-challan
router.post('/from-challan', protect, requireLicence, async (req, res) => {
  const { challanNumber, gst, discount, paymentStatus, newPayments, notes } = req.body;
  if (!challanNumber) return res.status(400).json({ error: 'Challan number required' });
  try {
    const challan = await Challan.findOne({ challanNumber, licenceId: req.licenceId });
    if (!challan) return res.status(404).json({ error: 'Challan not found' });

    const existing = await Billing.findOne({ challanId: challan._id, quotationId: null, licenceId: req.licenceId });
    if (existing) return res.status(400).json({ error: 'Invoice already exists for this challan', billing: existing });

    const invoiceNumber = await generateInvoiceNumber(req.licenceId);
    const gstRate = parseFloat(gst) || 0;
    const discountAmt = parseFloat(discount) || 0;
    const subtotal = challan.totalAmount;
    const totalAmount = subtotal + (subtotal * gstRate / 100) - discountAmt;

    // Process split payments
    let paidAmount = 0;
    const paymentHistory = [];
    if (newPayments && Array.isArray(newPayments)) {
      newPayments.forEach(p => {
        const amt = parseFloat(p.amount);
        if (amt > 0) {
          paidAmount += amt;
          paymentHistory.push({
            amount: amt,
            paymentMode: p.paymentMode || 'Cash',
            date: p.date || new Date(),
            notes: p.notes || ''
          });
        }
      });
    }

    const billing = await Billing.create({
      licenceId: req.licenceId, invoiceNumber, quotationId: null,
      challanId: challan._id, challanNumber: challan.challanNumber,
      vendorId: challan.vendorId, vendorName: challan.vendorName,
      items: challan.items, subtotal, gst: gstRate, discount: discountAmt,
      totalAmount, paidAmount, paymentHistory,
      notes: notes || '', paymentStatus: paymentStatus || 'pending',
      paymentMode: paymentHistory.length > 0 ? paymentHistory.map(h => h.paymentMode).join(', ') : ''
    });
    res.status(201).json({ success: true, billing });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/billings  (from quotation)
router.post('/', protect, requireLicence, async (req, res) => {
  const { quotationId, gst, discount, paymentStatus, newPayments, notes } = req.body;
  if (!quotationId) return res.status(400).json({ error: 'Quotation ID required' });
  try {
    const quotation = await Quotation.findOne({ _id: quotationId, licenceId: req.licenceId });
    if (!quotation) return res.status(404).json({ error: 'Quotation not found' });

    const invoiceNumber = await generateInvoiceNumber(req.licenceId);
    const gstRate = parseFloat(gst) || 0;
    const discountAmt = parseFloat(discount) || 0;
    const subtotal = quotation.totalAmount;
    const totalAmount = subtotal + (subtotal * gstRate / 100) - discountAmt;

    // Process split payments
    let paidAmount = 0;
    const paymentHistory = [];
    if (newPayments && Array.isArray(newPayments)) {
      newPayments.forEach(p => {
        const amt = parseFloat(p.amount);
        if (amt > 0) {
          paidAmount += amt;
          paymentHistory.push({
            amount: amt,
            paymentMode: p.paymentMode || 'Cash',
            date: p.date || new Date(),
            notes: p.notes || ''
          });
        }
      });
    }

    const billing = await Billing.create({
      licenceId: req.licenceId, invoiceNumber, quotationId,
      quotationNumber: quotation.quotationNumber,
      challanId: quotation.challanId, challanNumber: quotation.challanNumber,
      vendorId: quotation.vendorId, vendorName: quotation.vendorName,
      items: quotation.items, subtotal, gst: gstRate, discount: discountAmt,
      totalAmount, paidAmount, paymentHistory,
      notes: notes || '', paymentStatus: paymentStatus || 'pending',
      paymentMode: paymentHistory.length > 0 ? paymentHistory.map(h => h.paymentMode).join(', ') : ''
    });

    await Quotation.findByIdAndUpdate(quotationId, { status: 'billed' });
    res.status(201).json({ success: true, billing });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/billings
router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const { vendorId, paymentStatus } = req.query;
    const filter = { licenceId: req.licenceId };
    if (vendorId) filter.vendorId = vendorId;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    const billings = await Billing.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, billings });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/billings/detail/:billingId
router.get('/detail/:billingId', protect, requireLicence, async (req, res) => {
  try {
    const billing = await Billing.findOne({ _id: req.params.billingId, licenceId: req.licenceId });
    if (!billing) return res.status(404).json({ error: 'Billing not found' });
    res.json({ success: true, billing });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/billings/:billingId
router.put('/:billingId', protect, requireLicence, async (req, res) => {
  try {
    const { items, subtotal, gst, discount, paymentStatus, newPayments } = req.body;
    const billing = await Billing.findOne({ _id: req.params.billingId, licenceId: req.licenceId });
    if (!billing) return res.status(404).json({ error: 'Billing not found' });

    if (items) billing.items = items;
    if (subtotal !== undefined) billing.subtotal = subtotal;
    if (gst !== undefined) billing.gst = gst;
    if (discount !== undefined) billing.discount = discount;

    // Handle new payment entries
    if (newPayments && Array.isArray(newPayments)) {
      newPayments.forEach(p => {
        if (parseFloat(p.amount) > 0) {
          billing.paymentHistory.push({
            amount: parseFloat(p.amount),
            paymentMode: p.paymentMode,
            date: p.date || new Date(),
            notes: p.notes || ''
          });
        }
      });
      // Recalculate total paid
      billing.paidAmount = billing.paymentHistory.reduce((sum, p) => sum + p.amount, 0);
    }
    
    if (paymentStatus) billing.paymentStatus = paymentStatus;
    billing.totalAmount = billing.subtotal + (billing.subtotal * billing.gst / 100) - billing.discount;
    await billing.save();
    res.json({ success: true, billing });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/billings/:billingId
router.delete('/:billingId', protect, requireLicence, async (req, res) => {
  try {
    const billing = await Billing.findOneAndDelete({ _id: req.params.billingId, licenceId: req.licenceId });
    if (!billing) return res.status(404).json({ error: 'Billing not found' });
    res.json({ success: true, message: 'Billing deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
