import { getCategoryDisplayName } from './categoryHelper';

const fmt = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const cur = (n) =>
  '₹' + parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Builds HTML document for PDF export of one or multiple Challans.
 */
export function buildChallansPDFHTML(challans = [], company = {}, categories = []) {
  // Read Company Details from Settings (Passed in or fallback to localStorage)
  const companyName = company.name || localStorage.getItem('companyName') || 'Renic Garments ERP';
  const companyPhone = company.mobile || company.phone || localStorage.getItem('companyPhone') || '';
  const companyEmail = company.email || localStorage.getItem('companyEmail') || '';
  const companyAddress = company.address || localStorage.getItem('companyAddress') || '';
  const companyGST = company.gstNumber || company.gstin || localStorage.getItem('companyGST') || '';

  const challansHTML = challans.map((challan, index) => {
    const items = challan.items || [];
    const itemRows = items.map((item, i) => `
      <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafd'};">
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; text-align: center; color: #565959;">${i + 1}</td>
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; font-weight: 700; color: #0f1111;">${item.productName || '—'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; color: #0f1111;">${getCategoryDisplayName(item.category, categories) || '—'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; text-align: right; font-weight: 700; color: #0f1111;">${item.quantity || 0}</td>
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; color: #0f1111;">${getCategoryDisplayName(item.packagingType, categories) || item.packagingType || 'Piece'}</td>
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; text-align: right; color: #0f1111;">${cur(item.rate)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #edf1f5; text-align: right; font-weight: 800; color: #007185;">${cur(item.amount ?? (item.quantity * item.rate))}</td>
      </tr>
    `).join('');

    return `
      <div class="page" style="${index > 0 ? 'page-break-before: always;' : ''}">
        <!-- Company Settings Header (No User Name) -->
        <div class="header">
          <h1>${companyName.toUpperCase()}</h1>
          <p>${[companyAddress, companyPhone ? 'Mobile/Phone: ' + companyPhone : '', companyEmail ? 'Email: ' + companyEmail : '', companyGST ? 'GSTIN: ' + companyGST : ''].filter(Boolean).join(' | ')}</p>
          <div class="doc-badge">DELIVERY CHALLAN</div>
        </div>

        <!-- Meta Grid: LEFT SIDE = VENDOR DETAILS | RIGHT SIDE = CHALLAN DETAILS -->
        <div class="meta-grid">
          <!-- LEFT SIDE: VENDOR DETAILS -->
          <div class="meta-box left-side">
            <div class="meta-title">VENDOR DETAILS</div>
            <p style="font-weight: 800; font-size: 15px; color: #0f1111; margin-bottom: 4px;">${challan.vendorName || '—'}</p>
            <p><strong>Mobile:</strong> ${challan.vendorMobile || '—'}</p>
            <p><strong>GST Number:</strong> ${challan.gstNumber || 'N/A'}</p>
            <p><strong>Address:</strong> ${challan.address || 'N/A'}</p>
          </div>

          <!-- RIGHT SIDE: CHALLAN DETAILS & GIVEN DATA -->
          <div class="meta-box right-side" style="text-align: right;">
            <div class="meta-title">CHALLAN DETAILS</div>
            <div class="challan-num">${challan.challanNumber}</div>
            <p><strong>Challan Date:</strong> ${fmt(challan.createdAt)}</p>
            <p><strong>Return Status:</strong> <span style="font-weight:700; text-transform:uppercase; color:#007185;">${(challan.returnStatus || challan.status || 'active').replace(/_/g, ' ')}</span></p>
          </div>
        </div>

        <!-- Items Table -->
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 40px; text-align: center;">#</th>
              <th>PRODUCT NAME</th>
              <th>CATEGORY</th>
              <th style="text-align: right;">QTY</th>
              <th>PACKAGING TYPE</th>
              <th style="text-align: right;">RATE</th>
              <th style="text-align: right;">AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows || `<tr><td colspan="7" style="text-align:center; padding: 12px; color: #888;">No items recorded</td></tr>`}
          </tbody>
          <tfoot>
            <tr style="background: #f3f3f3; font-weight: 800;">
              <td colspan="3" style="padding: 10px; text-align: right; color: #0f1111;">TOTAL QUANTITY & AMOUNT:</td>
              <td style="padding: 10px; text-align: right; color: #0f1111;">${challan.totalQuantity || 0}</td>
              <td></td>
              <td></td>
              <td style="padding: 10px; text-align: right; color: #007185; font-size: 14px;">${cur(challan.totalAmount)}</td>
            </tr>
          </tfoot>
        </table>

        ${challan.remarks ? `<div class="remarks"><strong>Remarks / Notes:</strong> ${challan.remarks}</div>` : ''}

        <!-- Footer Signatures -->
        <div class="signatures">
          <div class="sig-box">Receiver's Signature</div>
          <div class="sig-box">For ${companyName}</div>
        </div>
      </div>
    `;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Delivery Challan PDF Export</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: "Segoe UI", Arial, sans-serif; font-size: 12px; color: #0f1111; background: #fff; padding: 20px; }
    .page { max-width: 800px; margin: 0 auto; padding: 30px; border: 1px solid #d5d9d9; border-radius: 6px; margin-bottom: 20px; background: #fff; }
    .header { text-align: center; border-bottom: 3px solid #007185; padding-bottom: 12px; margin-bottom: 20px; position: relative; }
    .header h1 { font-size: 24px; font-weight: 800; color: #007185; letter-spacing: 1.5px; margin-bottom: 4px; }
    .header p { font-size: 11px; color: #565959; }
    .doc-badge { display: inline-block; background: #007185; color: #fff; font-weight: 800; font-size: 11px; padding: 3px 14px; border-radius: 4px; margin-top: 6px; letter-spacing: 1px; }
    .meta-grid { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; background: #f6f6f6; padding: 14px; border-radius: 6px; border: 1px solid #d5d9d9; }
    .meta-box { flex: 1; }
    .meta-box.left-side { text-align: left; padding-right: 15px; }
    .meta-box.right-side { text-align: right; padding-left: 15px; }
    .meta-title { font-size: 10px; font-weight: 800; color: #565959; letter-spacing: 1px; margin-bottom: 6px; text-transform: uppercase; }
    .challan-num { font-size: 18px; font-weight: 800; color: #007185; margin-bottom: 4px; }
    .meta-box p { font-size: 11px; margin-bottom: 3px; color: #0f1111; }
    .data-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .data-table th { background: #f3f3f3; color: #0f1111; font-weight: 800; font-size: 11px; text-transform: uppercase; padding: 9px 8px; border-bottom: 2px solid #d5d9d9; text-align: left; }
    .remarks { background: #fff4e5; border-left: 4px solid #b12704; padding: 10px; border-radius: 4px; font-size: 11px; margin-bottom: 25px; color: #0f1111; }
    .signatures { display: flex; justify-content: space-between; margin-top: 40px; }
    .sig-box { width: 220px; text-align: center; border-top: 1px solid #0f1111; padding-top: 6px; font-weight: 700; font-size: 11px; color: #565959; }
    @media print {
      body { padding: 0; }
      .page { border: none; padding: 20px; margin-bottom: 0; }
    }
  </style>
</head>
<body>
  ${challansHTML}
</body>
</html>`;
}

/**
 * Triggers PDF export window auto-printing / saving.
 */
export function exportPDFDocument(htmlContent) {
  const win = window.open('', '_blank');
  if (!win) {
    alert('Popup blocked! Please allow popups to export PDF.');
    return;
  }
  win.document.write(htmlContent);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 400);
}
