const express    = require('express');
const router     = express.Router();
const Stock      = require('../models/Stock');
const Settings   = require('../models/Settings');
const { protect, requireLicence } = require('../middleware/auth');

// ── helpers ────────────────────────────────────────────────────────────────────
function padNum(n, len) {
  return String(n).padStart(len, '0');
}

/**
 * Generate SKU entries for a returned item.
 * piece mode: 1 SKU per unit
 * bulk  mode: floor(qty/bulkSize) bulk SKUs + remainder piece SKUs
 * Returns { entries: [{sku, mode, qty, barcodeText}], nextNumber }
 */
function generateSkuEntries({ productName, returnedQty, challanNumber, itemIdx, cfg, startNumber }) {
  const { skuPrefix, skuMode, bulkSize, skuPadLength } = cfg;
  const entries = [];
  let n = startNumber;

  if (skuMode === 'bulk' && bulkSize > 1 && returnedQty >= bulkSize) {
    const bulkCount = Math.floor(returnedQty / bulkSize);
    const remainder = returnedQty % bulkSize;

    for (let b = 0; b < bulkCount; b++) {
      const sku = `${skuPrefix}-${padNum(n, skuPadLength)}`;
      entries.push({ sku, mode: 'bulk', qty: bulkSize, barcodeText: sku });
      n++;
    }
    // leftover pieces
    for (let p = 0; p < remainder; p++) {
      const sku = `${skuPrefix}-${padNum(n, skuPadLength)}`;
      entries.push({ sku, mode: 'piece', qty: 1, barcodeText: sku });
      n++;
    }
  } else {
    // piece mode (or too few for a bulk)
    for (let p = 0; p < returnedQty; p++) {
      const sku = `${skuPrefix}-${padNum(n, skuPadLength)}`;
      entries.push({ sku, mode: 'piece', qty: 1, barcodeText: sku });
      n++;
    }
  }

  return { entries, nextNumber: n };
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/stock  — list all stock records for this licence
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', protect, requireLicence, async (req, res) => {
  try {
    const stocks = await Stock.find({ licenceId: req.licenceId })
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, data: stocks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/stock/report  — aggregate summary
// ─────────────────────────────────────────────────────────────────────────────
router.get('/report', protect, requireLicence, async (req, res) => {
  try {
    const stocks = await Stock.find({ licenceId: req.licenceId }).lean();

    const totalRecords      = stocks.length;
    const totalLabels       = stocks.reduce((s, r) => s + (r.totalLabels || 0), 0);
    const totalReturnedQty  = stocks.reduce((s, r) => s + (r.totalReturnedQty || 0), 0);

    // Group by vendor
    const byVendor = {};
    stocks.forEach(st => {
      const key = st.vendorName || 'Unknown';
      if (!byVendor[key]) byVendor[key] = { vendorName: key, records: 0, labels: 0, qty: 0 };
      byVendor[key].records++;
      byVendor[key].labels += st.totalLabels || 0;
      byVendor[key].qty    += st.totalReturnedQty || 0;
    });

    // Group by product
    const byProduct = {};
    stocks.forEach(st => {
      (st.items || []).forEach(item => {
        const key = item.productName || 'Unknown';
        if (!byProduct[key]) byProduct[key] = { productName: key, qty: 0, labels: 0 };
        byProduct[key].qty    += item.returnedQty || 0;
        byProduct[key].labels += (item.stockEntries || []).length;
      });
    });

    res.json({
      success: true,
      summary: { totalRecords, totalLabels, totalReturnedQty },
      byVendor: Object.values(byVendor),
      byProduct: Object.values(byProduct)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/stock/:id
// ─────────────────────────────────────────────────────────────────────────────
router.get('/:id', protect, requireLicence, async (req, res) => {
  try {
    const stock = await Stock.findOne({ _id: req.params.id, licenceId: req.licenceId }).lean();
    if (!stock) return res.status(404).json({ error: 'Stock record not found' });
    res.json({ success: true, data: stock });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/stock  — create stock from a challan
// Body: { challanId, challanNumber, vendorId, vendorName, items, notes }
// items: [{ productId, productName, packagingType, category, sentQty, returnedQty }]
// ─────────────────────────────────────────────────────────────────────────────
router.post('/', protect, requireLicence, async (req, res) => {
  const { challanId, challanNumber, vendorId, vendorName, items = [], notes } = req.body;

  if (!challanId || !items.length) {
    return res.status(400).json({ error: 'challanId and items are required' });
  }

  try {
    // Load stock config from settings
    const settingsDoc = await Settings.findOne({ licenceId: req.licenceId });
    const cfg = settingsDoc?.stockConfig || {
      skuPrefix: 'RG', skuMode: 'piece', bulkSize: 12, skuPadLength: 4, skuNextNumber: 1
    };

    let currentNumber = cfg.skuNextNumber || 1;
    let totalLabels   = 0;
    const stockItems  = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const returnedQty = Math.max(0, item.returnedQty || 0);
      if (returnedQty === 0) continue;

      const { entries, nextNumber } = generateSkuEntries({
        productName:  item.productName,
        returnedQty,
        challanNumber,
        itemIdx:      i,
        cfg,
        startNumber:  currentNumber
      });

      currentNumber = nextNumber;
      totalLabels  += entries.length;

      stockItems.push({
        productId:    item.productId || null,
        productName:  item.productName || '',
        packagingType:item.packagingType || 'piece',
        category:     item.category || '',
        sentQty:      item.sentQty || 0,
        returnedQty,
        stockEntries: entries
      });
    }

    // Persist the updated SKU sequence counter
    if (settingsDoc) {
      settingsDoc.stockConfig = { ...cfg, skuNextNumber: currentNumber };
      await settingsDoc.save();
    }

    const totalReturnedQty = stockItems.reduce((s, it) => s + it.returnedQty, 0);

    const stock = await Stock.create({
      licenceId:  req.licenceId,
      challanId,
      challanNumber,
      vendorId:   vendorId || null,
      vendorName: vendorName || '',
      items:      stockItems,
      totalReturnedQty,
      totalLabels,
      skuMode:    cfg.skuMode,
      bulkSize:   cfg.bulkSize,
      status:     'confirmed',
      notes:      notes || '',
      confirmedAt:new Date()
    });

    res.status(201).json({ success: true, data: stock });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/stock/:id
// ─────────────────────────────────────────────────────────────────────────────
router.delete('/:id', protect, requireLicence, async (req, res) => {
  try {
    const stock = await Stock.findOneAndDelete({ _id: req.params.id, licenceId: req.licenceId });
    if (!stock) return res.status(404).json({ error: 'Stock record not found' });
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
