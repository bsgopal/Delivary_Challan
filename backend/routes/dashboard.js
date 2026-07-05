const express = require('express');
const router = express.Router();
const Challan = require('../models/Challan');
const Billing = require('../models/Billing');
const Vendor = require('../models/Vendor');
const { protect, requireLicence } = require('../middleware/auth');

router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const [challans, billings, vendors] = await Promise.all([
      Challan.find({ licenceId: req.licenceId }),
      Billing.find({ licenceId: req.licenceId }),
      Vendor.find({ licenceId: req.licenceId })
    ]);
    const today = new Date();

    const overdueChallans = challans.filter(c => {
      if (c.returnStatus === 'fully_returned' || c.status === 'closed') return false;
      return c.returnDate && today > c.returnDate;
    });

    const nearDueChallans = challans.filter(c => {
      if (c.returnStatus === 'fully_returned' || c.status === 'closed') return false;
      if (!c.returnDate) return false;
      const daysLeft = Math.ceil((c.returnDate - today) / (1000 * 60 * 60 * 24));
      return daysLeft >= 0 && daysLeft <= 3;
    });

    res.json({
      success: true,
      stats: {
        totalChallans: challans.length,
        activeChallans: challans.filter(c => c.status === 'active').length,
        closedChallans: challans.filter(c => c.status === 'closed').length,
        totalVendors: vendors.length,
        overdueCount: overdueChallans.length,
        nearDueCount: nearDueChallans.length,
        notReturned: challans.filter(c => c.returnStatus === 'not_returned' && c.status !== 'closed').length,
        partiallyReturned: challans.filter(c => c.returnStatus === 'partially_returned').length,
        fullyReturned: challans.filter(c => c.returnStatus === 'fully_returned').length,
        totalBillings: billings.length,
        overdueChallans: overdueChallans.map(c => ({
          id: c._id, challanNumber: c.challanNumber, vendorName: c.vendorName,
          returnDate: c.returnDate, returnStatus: c.returnStatus,
          daysOverdue: Math.floor((today - c.returnDate) / (1000 * 60 * 60 * 24))
        })),
        nearDueChallans: nearDueChallans.map(c => ({
          id: c._id, challanNumber: c.challanNumber, vendorName: c.vendorName,
          returnDate: c.returnDate,
          daysLeft: Math.ceil((c.returnDate - today) / (1000 * 60 * 60 * 24))
        }))
      }
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/charts', protect, requireLicence, async (req, res) => {
  try {
    const [challans, vendors] = await Promise.all([
      Challan.find({ licenceId: req.licenceId }),
      Vendor.find({ licenceId: req.licenceId })
    ]);
    const monthlyData = {};
    for (let i = 0; i < 12; i++) {
      const mn = new Date(new Date().getFullYear(), i).toLocaleDateString('en-US', { month: 'short' });
      monthlyData[mn] = 0;
    }
    challans.forEach(c => {
      const mn = new Date(c.createdAt).toLocaleDateString('en-US', { month: 'short' });
      if (monthlyData[mn] !== undefined) monthlyData[mn]++;
    });
    res.json({
      success: true,
      monthlyChart: Object.entries(monthlyData).map(([month, count]) => ({ month, count })),
      vendorChart: vendors.map(v => ({
        vendorName: v.vendorName,
        deliveries: challans.filter(c => c.vendorId?.toString() === v._id.toString()).length
      }))
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
