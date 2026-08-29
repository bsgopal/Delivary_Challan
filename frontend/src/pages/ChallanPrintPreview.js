import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Paper, Button, Box, Typography, CircularProgress,
  Grid, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';

// ── date / currency helpers ───────────────────────────────────────────────────
const fmt = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
const cur = (n) =>
  '₹' + parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ── build the full HTML document string ─────────────────────────────────────
function buildDocHTML(challan, company, categories = []) {
  const rows = challan.items.map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#fafafa'}">
      <td>${i + 1}</td>
      <td style="font-weight:600">${item.productName || ''}</td>
      <td style="text-transform:capitalize">${getCategoryDisplayName(item.category, categories) || '—'}</td>
      <td style="text-align:right">${item.quantity}</td>
      <td style="text-transform:capitalize">${item.packagingType || '—'}</td>
      <td style="text-align:right">${cur(item.rate)}</td>
      <td style="text-align:right;font-weight:600">${cur(item.amount ?? item.quantity * item.rate)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Challan ${challan.challanNumber}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Arial,sans-serif;font-size:13px;color:#000;background:#fff;padding:20px}
    .page{max-width:780px;margin:0 auto;padding:32px;border:1px solid #ddd}
    .header{text-align:center;border-bottom:3px solid #1565c0;padding-bottom:14px;margin-bottom:18px}
    .header h1{font-size:26px;font-weight:800;color:#1565c0;letter-spacing:2px;margin-bottom:4px}
    .header p{font-size:12px;color:#555}
    .meta{display:flex;justify-content:space-between;margin-bottom:16px}
    .meta-left .challan-num{font-size:18px;font-weight:700;color:#1565c0}
    .meta-right{text-align:right}
    .meta-right .label{font-size:10px;color:#888;text-transform:uppercase;letter-spacing:1px}
    .meta-right .val{font-size:13px;font-weight:700;margin-bottom:6px}
    .meta-right .val.red{color:#c62828}
    .vendor-box{background:#f4f8fd;border:1px solid #bbdefb;border-radius:6px;padding:14px;margin-bottom:16px}
    .vendor-box h3{color:#1565c0;font-size:13px;margin-bottom:8px}
    .vendor-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px}
    .vendor-grid p{font-size:12px;line-height:1.6}
    h4.section{font-size:13px;font-weight:700;margin-bottom:8px}
    table{width:100%;border-collapse:collapse;margin-bottom:14px}
    th,td{border:1px solid #ccc;padding:7px 10px;font-size:12px}
    th{background:#1565c0;color:#fff;font-weight:700}
    .total-row td{background:#e3f2fd;font-weight:700;color:#1565c0;font-size:13px}
    .remarks-box{background:#fffde7;border:1px solid #ffe082;border-radius:4px;padding:10px;margin-bottom:16px;font-size:12px}
    .sig{display:flex;justify-content:space-between;margin-top:36px;padding-top:12px;border-top:1px solid #ddd}
    .sig-item{text-align:center;width:45%}
    .sig-line{border-bottom:1px solid #aaa;height:50px;margin-bottom:6px}
    .sig-item p{font-size:12px;font-weight:700}
    .footer{text-align:center;margin-top:20px;padding-top:10px;border-top:1px solid #eee;font-size:10px;color:#aaa}
    @media print{
      body{padding:0}
      .page{border:none;padding:16px;max-width:100%}
      @page{size:A4 portrait;margin:10mm}
    }
  </style>
</head>
<body>
<div class="page">
  <div class="header">
    <h1>DELIVERY CHALLAN</h1>
    <p>${company.name || 'Renic Garments'} — ${company.tagline || 'Garment Distribution System'}</p>
    ${company.address ? `<p style="font-size:11px;color:#666;margin-top:2px">${company.address}</p>` : ''}
    ${company.phone || company.gst ? `<p style="font-size:11px;color:#666">${[company.phone, company.gst ? 'GST: ' + company.gst : ''].filter(Boolean).join(' | ')}</p>` : ''}
  </div>

  <div class="meta">
    <div class="meta-left">
      <div class="label" style="font-size:10px;color:#888;text-transform:uppercase;letter-spacing:1px">Challan Number</div>
      <div class="challan-num">${challan.challanNumber}</div>
    </div>
    <div class="meta-right">
      <div class="label">Created Date</div>
      <div class="val">${fmt(challan.createdAt)}</div>
      <div class="label">Expected Return Date</div>
      <div class="val red">${fmt(challan.returnDate)}</div>
    </div>
  </div>

  <div class="vendor-box">
    <h3>Vendor Details</h3>
    <div class="vendor-grid">
      <p><strong>Name:</strong> ${challan.vendorName || '—'}</p>
      <p><strong>Address:</strong> ${challan.address || '—'}</p>
      <p><strong>Mobile:</strong> ${challan.vendorMobile || '—'}</p>
      ${challan.poNumber ? `<p><strong>PO Number:</strong> ${challan.poNumber}</p>` : '<p></p>'}
      <p><strong>GST:</strong> ${challan.gstNumber || '—'}</p>
    </div>
  </div>

  <h4 class="section">Items</h4>
  <table>
    <thead>
      <tr>
        <th>S.No</th><th>Product Name</th><th>Category</th>
        <th style="text-align:right">Quantity</th><th>Packaging Type</th>
        <th style="text-align:right">Rate</th><th style="text-align:right">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      <tr class="total-row">
        <td colspan="6" style="text-align:right">Total Amount:</td>
        <td style="text-align:right">${cur(challan.totalAmount)}</td>
      </tr>
    </tbody>
  </table>

  ${challan.remarks ? `<div class="remarks-box"><strong>Remarks:</strong> ${challan.remarks}</div>` : ''}

  <div class="sig">
    <div class="sig-item">
      <div class="sig-line"></div>
      <p>Receiver Signature</p>
    </div>
    <div class="sig-item">
      <div class="sig-line"></div>
      <p>Company Signature</p>
    </div>
  </div>

  <div class="footer">
    <p>This is a computer-generated document. Generated on: ${new Date().toLocaleString('en-IN')}</p>
  </div>
</div>
</body>
</html>`;
}

// ═══════════════════════════════════════════════════════════════════════════════
function ChallanPrintPreview() {
  const { challanId } = useParams();
  const [challan,  setChallan]  = useState(null);
  const [categories, setCategories] = useState([]);
  const [company,  setCompany]  = useState({ name: 'Renic Garments', tagline: 'Garment Distribution System' });
  const [loading,  setLoading]  = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get(`/challans/detail/${challanId}`),
      api.get('/settings'),
      api.get('/packaging-categories').catch(() => ({ data: { categories: [] } })),
    ]).then(([cRes, sRes, catRes]) => {
      setChallan(cRes.data.challan);
      if (sRes.data.settings?.companyInfo) setCompany(sRes.data.settings.companyInfo);
      if (catRes.data?.categories) setCategories(catRes.data.categories);
    }).catch(console.error)
      .finally(() => setLoading(false));
  }, [challanId]);

  // ── Print: opens browser print dialog on the current page ────────────────
  const handlePrint = () => {
    // Inject temporary print-only styles that hide everything except the doc
    const style = document.createElement('style');
    style.id = '__challan_print_style__';
    style.textContent = `
      @media print {
        body > * { display: none !important; }
        #__challan_print_frame__ { display: block !important; position: fixed;
          top:0;left:0;width:100%;height:100%;border:none;z-index:99999; }
        @page { size: A4 portrait; margin: 10mm; }
      }`;
    document.head.appendChild(style);

    // Create / update hidden iframe
    let iframe = document.getElementById('__challan_print_frame__');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = '__challan_print_frame__';
      iframe.style.cssText = 'display:none;position:fixed;top:0;left:0;width:0;height:0;border:none;';
      document.body.appendChild(iframe);
    }
    iframe.srcdoc = buildDocHTML(challan, company, categories);

    iframe.onload = () => {
      window.print();
      // cleanup
      setTimeout(() => {
        const s = document.getElementById('__challan_print_style__');
        if (s) s.remove();
        iframe.style.display = 'none';
        iframe.onload = null;
      }, 500);
    };
  };

  // ── Download PDF: open new window → auto-print → browser saves as PDF ────
  const handleDownloadPDF = () => {
    const html = buildDocHTML(challan, company, categories);
    const win = window.open('', '_blank', 'width=850,height=1100');
    win.document.open();
    win.document.write(html);
    win.document.close();
    // Give fonts/images time to load, then trigger print-to-PDF
    win.onload = () => {
      setTimeout(() => {
        win.focus();
        win.print();
        // win.close() — keep open so user can also save manually
      }, 400);
    };
  };

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
      <CircularProgress />
    </Box>
  );
  if (!challan) return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography>Challan not found.</Typography>
    </Container>
  );

  return (
    <>
      {/* ── Action bar ── */}
      <Box sx={{
        p: 2, display: 'flex', gap: 2, justifyContent: 'center', alignItems: 'center',
        backgroundColor: '#f5f5f5', borderBottom: '1px solid #e0e0e0',
        '@media print': { display: 'none' },
      }}>
        <Button variant="outlined" startIcon={<ArrowBackIcon />}
          onClick={() => navigate(`/challan/${challanId}`)}
          sx={{ textTransform: 'none', fontWeight: 600 }}>
          Back
        </Button>
        <Button variant="contained" startIcon={<PrintIcon />} onClick={handlePrint}
          sx={{ textTransform: 'none', fontWeight: 600, background: '#1565c0' }}>
          Print
        </Button>
        <Button variant="contained" color="warning" startIcon={<DownloadIcon />} onClick={handleDownloadPDF}
          sx={{ textTransform: 'none', fontWeight: 600 }}>
          Download PDF
        </Button>
      </Box>

      {/* ── A4 preview ── */}
      <Container maxWidth="md" sx={{ py: 3 }}>
        <Paper elevation={3} sx={{ p: { xs: 3, sm: 5 }, backgroundColor: '#fff', fontFamily: 'Arial, sans-serif' }}>

          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 2, borderBottom: '3px solid #1565c0', pb: 2 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: '#1565c0', letterSpacing: 2, mb: 0.5 }}>
              DELIVERY CHALLAN
            </Typography>
            <Typography variant="body2" sx={{ color: '#555' }}>
              {company.name || 'Renic Garments'} — {company.tagline || 'Garment Distribution System'}
            </Typography>
            {company.address && (
              <Typography variant="caption" sx={{ color: '#777', display: 'block' }}>{company.address}</Typography>
            )}
            {(company.phone || company.gst) && (
              <Typography variant="caption" sx={{ color: '#777', display: 'block' }}>
                {[company.phone, company.gst ? 'GST: ' + company.gst : ''].filter(Boolean).join(' | ')}
              </Typography>
            )}
          </Box>

          {/* Meta */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={6}>
              <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1 }}>
                Challan Number
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1565c0' }}>{challan.challanNumber}</Typography>
            </Grid>
            <Grid item xs={6} sx={{ textAlign: 'right' }}>
              <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>
                Created Date
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, mb: 1 }}>{fmt(challan.createdAt)}</Typography>
              <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>
                Expected Return Date
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, color: '#c62828' }}>{fmt(challan.returnDate)}</Typography>
            </Grid>
          </Grid>

          {/* Vendor */}
          <Box sx={{ mb: 3, p: 2, backgroundColor: '#f4f8fd', border: '1px solid #bbdefb', borderRadius: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1565c0', mb: 1 }}>Vendor Details</Typography>
            <Grid container spacing={1}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2"><strong>Name:</strong>&nbsp;{challan.vendorName || '—'}</Typography>
                <Typography variant="body2"><strong>Mobile:</strong>&nbsp;{challan.vendorMobile || '—'}</Typography>
                <Typography variant="body2"><strong>GST:</strong>&nbsp;{challan.gstNumber || '—'}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2"><strong>Address:</strong>&nbsp;{challan.address || '—'}</Typography>
                {challan.poNumber && <Typography variant="body2"><strong>PO:</strong>&nbsp;{challan.poNumber}</Typography>}
              </Grid>
            </Grid>
          </Box>

          {/* Items */}
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Items</Typography>
          <TableContainer sx={{ mb: 3 }}>
            <Table sx={{ borderCollapse: 'collapse', '& td,& th': { border: '1px solid #ccc', padding: '8px 12px' } }}>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#1565c0' }}>
                  {['S.No', 'Product Name', 'Category', 'Quantity', 'Packaging Type', 'Rate', 'Amount'].map(h => (
                    <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}
                      align={['Quantity', 'Rate', 'Amount'].includes(h) ? 'right' : 'left'}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {challan.items.map((item, i) => (
                  <TableRow key={item.id} sx={{ backgroundColor: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{item.productName}</TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>{item.category || '—'}</TableCell>
                    <TableCell align="right">{item.quantity}</TableCell>
                    <TableCell sx={{ textTransform: 'capitalize' }}>{item.packagingType || '—'}</TableCell>
                    <TableCell align="right">{cur(item.rate)}</TableCell>
                    <TableCell align="right">{cur(item.amount ?? item.quantity * item.rate)}</TableCell>
                  </TableRow>
                ))}
                <TableRow sx={{ backgroundColor: '#e3f2fd' }}>
                  <TableCell colSpan={6} align="right" sx={{ fontWeight: 700 }}>Total Amount:</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 800, color: '#1565c0', fontSize: '1rem' }}>
                    {cur(challan.totalAmount)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>

          {challan.remarks && (
            <Box sx={{ mb: 3, p: 2, backgroundColor: '#fffde7', border: '1px solid #ffe082', borderRadius: 1 }}>
              <Typography variant="body2"><strong>Remarks:</strong>&nbsp;{challan.remarks}</Typography>
            </Box>
          )}

          {/* Signatures */}
          <Box sx={{ mt: 5, pt: 2, borderTop: '1px solid #ddd' }}>
            <Grid container spacing={4}>
              {['Receiver Signature', 'Company Signature'].map(label => (
                <Grid item xs={6} key={label} sx={{ textAlign: 'center' }}>
                  <Box sx={{ height: 60, borderBottom: '1px solid #aaa', mb: 1, mx: 4 }} />
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>{label}</Typography>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* Footer */}
          <Box sx={{ mt: 4, pt: 2, borderTop: '1px solid #eee', textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: '#999', display: 'block' }}>
              This is a computer-generated document.
            </Typography>
            <Typography variant="caption" sx={{ color: '#bbb', display: 'block' }}>
              Generated on: {new Date().toLocaleString('en-IN')}
            </Typography>
          </Box>
        </Paper>
      </Container>
    </>
  );
}

export default ChallanPrintPreview;
