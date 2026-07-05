const express = require('express');
const router = express.Router();
const Vendor = require('../models/Vendor');
const Challan = require('../models/Challan');
const { protect, requireLicence } = require('../middleware/auth');

router.post('/', protect, requireLicence, async (req, res) => {
  const { vendorName, mobile, gstNumber, address, email } = req.body;
  if (!vendorName || !mobile) return res.status(400).json({ error: 'Vendor name and mobile required' });
  try {
    const vendor = await Vendor.create({ licenceId: req.licenceId, vendorName, mobile, gstNumber, address, email });
    res.status(201).json({ success: true, vendor });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const [vendors, challans] = await Promise.all([
      Vendor.find({ licenceId: req.licenceId }),
      Challan.find({ licenceId: req.licenceId })
    ]);
    const vendorsWithStats = vendors.map(v => ({
      ...v.toJSON(),
      totalChallans: challans.filter(c => c.vendorId?.toString() === v._id.toString()).length,
      pendingDeliveries: challans.filter(c => c.vendorId?.toString() === v._id.toString() && c.status === 'active').length,
      deliveredOrders: challans.filter(c => c.vendorId?.toString() === v._id.toString() && c.status === 'closed').length
    }));
    res.json({ success: true, vendors: vendorsWithStats });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:vendorId', protect, requireLicence, async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ _id: req.params.vendorId, licenceId: req.licenceId });
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    const challans = await Challan.find({ vendorId: vendor._id, licenceId: req.licenceId });
    res.json({
      success: true,
      vendor: {
        ...vendor.toJSON(),
        totalChallans: challans.length,
        recentDeliveries: challans.slice(-5).map(c => c.toJSON()),
        totalQuantity: challans.reduce((s, c) => s + c.items.reduce((si, i) => si + i.quantity, 0), 0)
      }
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.put('/:vendorId', protect, requireLicence, async (req, res) => {
  try {
    const vendor = await Vendor.findOneAndUpdate(
      { _id: req.params.vendorId, licenceId: req.licenceId },
      { $set: req.body }, { new: true }
    );
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ success: true, vendor });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:vendorId', protect, requireLicence, async (req, res) => {
  try {
    const vendor = await Vendor.findOneAndDelete({ _id: req.params.vendorId, licenceId: req.licenceId });
    if (!vendor) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ success: true, message: 'Vendor deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
