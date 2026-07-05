const express = require('express');
const router = express.Router();
const Challan = require('../models/Challan');
const Vendor = require('../models/Vendor');
const { protect, requireLicence } = require('../middleware/auth');

router.get('/daily', protect, requireLicence, async (req, res) => {
  try {
    const { date } = req.query;
    const fd = date ? new Date(date) : new Date();
    const start = new Date(fd); start.setHours(0, 0, 0, 0);
    const end = new Date(fd); end.setHours(23, 59, 59, 999);
    const challans = await Challan.find({ licenceId: req.licenceId, createdAt: { $gte: start, $lte: end } });
    res.json({ success: true, report: { date, totalChallans: challans.length, totalAmount: challans.reduce((s, c) => s + c.totalAmount, 0), challans } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/weekly', protect, requireLicence, async (req, res) => {
  try {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const challans = await Challan.find({ licenceId: req.licenceId, createdAt: { $gte: weekAgo, $lte: today } });
    res.json({ success: true, report: { period: `${weekAgo.toLocaleDateString()} - ${today.toLocaleDateString()}`, totalChallans: challans.length, totalAmount: challans.reduce((s, c) => s + c.totalAmount, 0), challans } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/monthly', protect, requireLicence, async (req, res) => {
  try {
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const challans = await Challan.find({ licenceId: req.licenceId, createdAt: { $gte: monthStart, $lte: today } });
    res.json({ success: true, report: { month: today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), totalChallans: challans.length, totalAmount: challans.reduce((s, c) => s + c.totalAmount, 0), challans } });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/vendor-wise', protect, requireLicence, async (req, res) => {
  try {
    const [challans, vendors] = await Promise.all([Challan.find({ licenceId: req.licenceId }), Vendor.find({ licenceId: req.licenceId })]);
    const today = new Date();
    const report = vendors.map(vendor => {
      const vc = challans.filter(c => c.vendorId?.toString() === vendor._id.toString());
      const totalReturned = vc.reduce((s, c) => s + (c.returnedQuantity || 0), 0);
      const totalQty = vc.reduce((s, c) => s + (c.totalQuantity || 0), 0);
      return {
        vendorId: vendor._id, vendorName: vendor.vendorName, mobile: vendor.mobile,
        gstNumber: vendor.gstNumber, address: vendor.address,
        totalChallans: vc.length, totalAmount: vc.reduce((s, c) => s + (c.totalAmount || 0), 0),
        totalQuantity: totalQty, totalReturned, remaining: totalQty - totalReturned,
        active: vc.filter(c => c.status === 'active').length,
        closed: vc.filter(c => c.status === 'closed').length,
        overdue: vc.filter(c => { if (c.returnStatus === 'fully_returned' || c.status === 'closed') return false; return c.returnDate && today > c.returnDate; }).length,
        challans: vc.map(c => ({ id: c._id, challanNumber: c.challanNumber, createdAt: c.createdAt, returnDate: c.returnDate, totalQuantity: c.totalQuantity, returnedQuantity: c.returnedQuantity || 0, remaining: (c.totalQuantity || 0) - (c.returnedQuantity || 0), totalAmount: c.totalAmount, status: c.status, returnStatus: c.returnStatus }))
      };
    });
    res.json({ success: true, report });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/pending-deliveries', protect, requireLicence, async (req, res) => {
  try {
    const [challans, vendors] = await Promise.all([Challan.find({ licenceId: req.licenceId, status: 'active' }), Vendor.find({ licenceId: req.licenceId })]);
    const report = challans.map(c => {
      const vendor = vendors.find(v => v._id.toString() === c.vendorId?.toString());
      return { challanNumber: c.challanNumber, vendorName: vendor?.vendorName || c.vendorName, createdDate: c.createdAt, totalAmount: c.totalAmount, status: c.status };
    });
    res.json({ success: true, report });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/product-quantity', protect, requireLicence, async (req, res) => {
  try {
    const challans = await Challan.find({ licenceId: req.licenceId });
    const productMap = {};
    challans.forEach(c => c.items.forEach(i => { productMap[i.productName] = (productMap[i.productName] || 0) + i.quantity; }));
    res.json({ success: true, report: Object.entries(productMap).map(([productName, totalQuantity]) => ({ productName, totalQuantity })) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/size-wise', protect, requireLicence, async (req, res) => {
  try {
    const challans = await Challan.find({ licenceId: req.licenceId });
    const sizeMap = {};
    challans.forEach(c => c.items.forEach(i => { const k = i.size || 'Unspecified'; sizeMap[k] = (sizeMap[k] || 0) + i.quantity; }));
    res.json({ success: true, report: Object.entries(sizeMap).map(([size, totalQuantity]) => ({ size, totalQuantity })) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
