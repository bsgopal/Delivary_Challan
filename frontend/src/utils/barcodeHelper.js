/**
 * Generates a Code 128B barcode SVG for any printable ASCII string.
 */
export function textToCode128SVG(code) {
  const patterns = [
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142411","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
  ];

  let checksum = 104; // Start Code B
  let pattern  = patterns[104];

  for (let i = 0; i < code.length; i++) {
    const charCode = code.charCodeAt(i);
    const val = charCode >= 32 && charCode <= 126 ? charCode - 32 : 0;
    checksum += val * (i + 1);
    pattern  += patterns[val] || patterns[0];
  }

  const checkIndex = checksum % 103;
  pattern += patterns[checkIndex];
  pattern += patterns[106]; // Stop

  let x    = 0;
  let rects = '';
  for (let i = 0; i < pattern.length; i++) {
    const width = parseInt(pattern[i], 10);
    if (i % 2 === 0) {
      rects += `<rect x="${x}" y="0" width="${width * 1.8}" height="45" fill="#000"/>`;
    }
    x += width * 1.8;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} 45" width="${x}" height="45">${rects}</svg>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Build label cards from pre-created stock record (with stockEntries)
// ─────────────────────────────────────────────────────────────────────────────
function buildLabelsFromStockRecord(stockRecord, companyName) {
  const labels = [];
  (stockRecord.items || []).forEach(item => {
    (item.stockEntries || []).forEach(entry => {
      const svg = textToCode128SVG(entry.barcodeText);
      const modeLabel = entry.mode === 'bulk'
        ? `BULK — ${entry.qty} PCS`
        : `PIECE — 1 PCS`;
      labels.push(`
        <div class="barcode-card">
          <div class="company-tag">${companyName.toUpperCase()}</div>
          <div class="product-title">${item.productName || 'Garment Item'}</div>
          <div class="item-meta">Challan: <strong>${stockRecord.challanNumber}</strong> &nbsp;|&nbsp; Vendor: <strong>${stockRecord.vendorName || 'N/A'}</strong></div>
          <div class="item-meta"><strong>${modeLabel}</strong> &nbsp;|&nbsp; Type: <strong>${item.packagingType || 'PCS'}</strong></div>
          <div class="barcode-svg">${svg}</div>
          <div class="barcode-num">${entry.sku}</div>
        </div>
      `);
    });
  });
  return labels;
}

// ─────────────────────────────────────────────────────────────────────────────
// Build labels from a raw challan (return-tracking screen, no stock record yet)
// Piece mode: 1 label per unit.  Bulk mode: 1 per bundle + leftover pieces.
// ─────────────────────────────────────────────────────────────────────────────
function buildLabelsFromChallan(challan, companyName, stockConfig = {}) {
  const { skuMode = 'piece', bulkSize = 12 } = stockConfig;
  const totalReturnedOverall = challan.returnedQuantity || 0;

  const getReturnedQtyForItem = (item) => {
    if (item.returnedQty != null && item.returnedQty > 0) return item.returnedQty;
    if ((challan.items || []).length === 1) return totalReturnedOverall;
    const totalSent = (challan.items || []).reduce((s, it) => s + (it.quantity || 0), 0);
    if (totalSent === 0) return 0;
    return Math.round(totalReturnedOverall * ((item.quantity || 0) / totalSent));
  };

  const labels = [];
  (challan.items || []).forEach((item, itemIdx) => {
    const returnedQty = getReturnedQtyForItem(item);
    if (returnedQty <= 0) return;

    if (skuMode === 'bulk' && bulkSize > 1 && returnedQty >= bulkSize) {
      const bulkCount = Math.floor(returnedQty / bulkSize);
      const remainder = returnedQty % bulkSize;

      for (let b = 1; b <= bulkCount; b++) {
        const code = `${challan.challanNumber}-P${itemIdx + 1}-B${String(b).padStart(3,'0')}`;
        labels.push(`
          <div class="barcode-card">
            <div class="company-tag">${companyName.toUpperCase()}</div>
            <div class="product-title">${item.productName || 'Item'}</div>
            <div class="item-meta">Challan: <strong>${challan.challanNumber}</strong> &nbsp;|&nbsp; Vendor: <strong>${challan.vendorName || 'N/A'}</strong></div>
            <div class="item-meta"><strong>BULK ${b}/${bulkCount}</strong> — ${bulkSize} PCS per bundle</div>
            <div class="barcode-svg">${textToCode128SVG(code)}</div>
            <div class="barcode-num">${code}</div>
          </div>`);
      }
      for (let p = 1; p <= remainder; p++) {
        const code = `${challan.challanNumber}-P${itemIdx + 1}-R${String(p).padStart(3,'0')}`;
        labels.push(`
          <div class="barcode-card">
            <div class="company-tag">${companyName.toUpperCase()}</div>
            <div class="product-title">${item.productName || 'Item'}</div>
            <div class="item-meta">Challan: <strong>${challan.challanNumber}</strong> &nbsp;|&nbsp; Vendor: <strong>${challan.vendorName || 'N/A'}</strong></div>
            <div class="item-meta"><strong>PIECE ${p}/${remainder}</strong> (leftover)</div>
            <div class="barcode-svg">${textToCode128SVG(code)}</div>
            <div class="barcode-num">${code}</div>
          </div>`);
      }
    } else {
      // piece mode
      for (let u = 1; u <= returnedQty; u++) {
        const code = `${challan.challanNumber}-P${itemIdx + 1}-${String(u).padStart(3,'0')}`;
        labels.push(`
          <div class="barcode-card">
            <div class="company-tag">${companyName.toUpperCase()}</div>
            <div class="product-title">${item.productName || 'Item'}</div>
            <div class="item-meta">Challan: <strong>${challan.challanNumber}</strong> &nbsp;|&nbsp; Vendor: <strong>${challan.vendorName || 'N/A'}</strong></div>
            <div class="item-meta">Unit: <strong>${u} / ${returnedQty}</strong> &nbsp;|&nbsp; Type: <strong>${item.packagingType || 'PCS'}</strong></div>
            <div class="barcode-svg">${textToCode128SVG(code)}</div>
            <div class="barcode-num">${code}</div>
          </div>`);
      }
    }
  });
  return labels;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared HTML wrapper
// ─────────────────────────────────────────────────────────────────────────────
function wrapLabelsHTML(labels, title, companyName) {
  const total = labels.length;
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Segoe UI", Arial, sans-serif; font-size: 11px; color: #0f1111; background: #f5f5f5; padding: 16px; }
    .page-header { text-align: center; margin-bottom: 14px; }
    .page-header h2 { font-size: 16px; color: #0f1111; font-weight: 800; }
    .page-header p  { font-size: 11px; color: #565959; margin-top: 3px; }
    .label-count { display: inline-block; background: #007185; color: #fff;
                   font-size: 11px; font-weight: 700; border-radius: 20px;
                   padding: 2px 12px; margin-top: 5px; }
    .label-grid { display: flex; flex-wrap: wrap; gap: 12px; }
    .barcode-card {
      width: 210px; border: 2px dashed #007185; border-radius: 7px;
      padding: 9px 9px 7px; text-align: center; background: #fff;
      page-break-inside: avoid;
    }
    .company-tag    { font-size: 8px; font-weight: 800; color: #007185; letter-spacing: 0.5px; margin-bottom: 3px; }
    .product-title  { font-size: 12px; font-weight: 800; color: #0f1111; margin-bottom: 3px;
                      border-bottom: 1px solid #e7e7e7; padding-bottom: 2px;
                      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .item-meta      { font-size: 9px; color: #565959; margin-bottom: 2px; }
    .barcode-svg    { margin: 6px 0 3px; display: flex; justify-content: center; overflow: hidden; }
    .barcode-svg svg{ max-width: 100%; height: auto; }
    .barcode-num    { font-size: 9.5px; font-weight: 800; letter-spacing: 1px; color: #0f1111; }
    @media print {
      body { background: #fff; padding: 3mm; }
      .page-header { margin-bottom: 8px; }
      .no-print { display: none !important; }
      .barcode-card { border: 1.5px solid #000; border-radius: 0; }
    }
  </style>
</head>
<body>
  <div class="page-header no-print">
    <h2>📦 ${title}</h2>
    <p>Company: <strong>${companyName}</strong></p>
    <div class="label-count">${total} Labels</div>
  </div>
  <div class="label-grid">
    ${labels.join('\n') || '<p style="color:#c40000;padding:20px">No returned items found.</p>'}
  </div>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Build HTML for barcodes from a Stock DB record (has pre-generated SKUs).
 */
export function buildStockRecordBarcodeHTML(stockRecord, company = {}) {
  const companyName = company.name || localStorage.getItem('companyName') || 'Renic Garments';
  const labels = buildLabelsFromStockRecord(stockRecord, companyName);
  return wrapLabelsHTML(labels, `Stock Labels — ${stockRecord.challanNumber}`, companyName);
}

/**
 * Build HTML for barcodes directly from a challan (return-tracking flow).
 * Uses stockConfig from settings for piece/bulk logic.
 */
export function buildReturnChallanBarcodeHTML(challan, company = {}, stockConfig = {}) {
  const companyName = company.name || localStorage.getItem('companyName') || 'Renic Garments';
  const labels = buildLabelsFromChallan(challan, companyName, stockConfig);
  return wrapLabelsHTML(labels, `Return Labels — ${challan.challanNumber}`, companyName);
}

/**
 * Print barcodes for a Stock DB record (reprint from Stock Management page).
 */
export function printStockRecordBarcodes(stockRecord, company = {}) {
  const html = buildStockRecordBarcodeHTML(stockRecord, company);
  openPrintWindow(html);
}

/**
 * Print barcodes directly from a challan (return-tracking screen).
 */
export function printReturnedChallanBarcodes(challan, company = {}, stockConfig = {}) {
  const html = buildReturnChallanBarcodeHTML(challan, company, stockConfig);
  openPrintWindow(html);
}

function openPrintWindow(html) {
  const win = window.open('', '_blank', 'width=900,height=950');
  if (!win) { alert('Popup blocked! Please allow popups to print barcode labels.'); return; }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 500);
}
