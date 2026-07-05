import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Box, Typography, CircularProgress, IconButton,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Chip, Card, TextField, InputAdornment, Grid, Divider, Paper,
  FormControl, InputLabel, Select, MenuItem, Stack,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import PaymentsIcon      from '@mui/icons-material/Payments';
import RefreshIcon from '@mui/icons-material/Refresh';
import ReceiptIcon from '@mui/icons-material/Receipt';
import api from '../utils/api';

const fmtDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const cur = (n) =>
  '₹' + parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ── build the Invoice HTML document ──────────────────────────────────────
function buildInvoiceHTML(billing, company) {
  const items = billing.items || [];
  const rows = items.map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#fafafa'}">
      <td>${i + 1}</td>
      <td style="font-weight:600">${item.productName}</td>
      <td>${item.category || '—'}</td>
      <td style="text-align:right">${item.quantity}</td>
      <td style="text-transform:capitalize">${item.packagingType || '—'}</td>
      <td style="text-align:right">${cur(item.rate)}</td>
      <td style="text-align:right;font-weight:600">${cur(item.amount ?? item.quantity * item.rate)}</td>
    </tr>`).join('');

  const historyRows = (billing.paymentHistory || []).map((h, i) => `
    <tr>
      <td>${fmtDate(h.date)}</td>
      <td>${h.paymentMode}</td>
      <td>${h.notes || '—'}</td>
      <td style="text-align:right;font-weight:600">${cur(h.amount)}</td>
    </tr>`).join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>Invoice ${billing.invoiceNumber}</title>
  <style>
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Arial,sans-serif;font-size:12px;color:#333;padding:20px}
    .page{max-width:800px;margin:0 auto;padding:30px;border:1px solid #eee}
    .header{text-align:center;border-bottom:3px solid #1565c0;margin-bottom:20px;padding-bottom:10px}
    .header h1{font-size:24px;color:#1565c0}
    .meta-table{width:100%;margin-bottom:20px}
    .meta-table td{padding:5px 0;vertical-align:top}
    table.items{width:100%;border-collapse:collapse;margin-top:10px}
    table.items th{background:#1565c0;color:#fff;padding:8px;text-align:left}
    table.items td{border:1px solid #eee;padding:8px}
    .summary{float:right;width:300px;margin-top:20px}
    .summary table{width:100%;border-collapse:collapse}
    .summary td{padding:5px;border-bottom:1px solid #eee}
    .total-row{background:#e3f2fd;font-weight:bold;color:#1565c0}
    .history-section{margin-top:30px;clear:both}
    .history-section h3{border-bottom:1px solid #ccc;padding-bottom:5px;margin-bottom:10px}
    @media print{ .page{border:none} @page{size:A4;margin:10mm} }
  </style></head><body><div class="page">
    <div class="header">
      <h1>${billing.paymentStatus === 'paid' ? 'PAYMENT RECEIPT' : 'TAX INVOICE'}</h1>
      <p><strong>${company.name || 'Renic Garments'}</strong></p>
      <p>${company.address || ''}</p>
    </div>
    <table class="meta-table">
      <tr>
        <td><strong>Invoice #:</strong> ${billing.invoiceNumber}<br/><strong>Challan #:</strong> ${billing.challanNumber || '—'}</td>
        <td style="text-align:right"><strong>Date:</strong> ${fmtDate(billing.createdAt)}<br/><strong>Status:</strong> ${billing.paymentStatus.toUpperCase()}</td>
      </tr>
      <tr><td colspan="2" style="padding-top:15px"><strong>Billed To:</strong><br/>${billing.vendorName || '—'}</td></tr>
    </table>
    <table class="items">
      <thead><tr><th>#</th><th>Product</th><th>Cat</th><th>Qty</th><th>Unit</th><th>Rate</th><th>Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="summary">
      <table>
        <tr><td>Subtotal</td><td style="text-align:right">${cur(billing.subtotal)}</td></tr>
        <tr><td>GST (${billing.gst}%)</td><td style="text-align:right">+${cur(billing.subtotal * billing.gst / 100)}</td></tr>
        <tr><td>Discount</td><td style="text-align:right">-${cur(billing.discount)}</td></tr>
        <tr class="total-row"><td>Total</td><td style="text-align:right">${cur(billing.totalAmount)}</td></tr>
        <tr><td>Paid</td><td style="text-align:right">${cur(billing.paidAmount)}</td></tr>
        <tr style="color: #d32f2f; font-weight: bold;"><td>Pending</td><td style="text-align:right">${cur(billing.totalAmount - (billing.paidAmount || 0))}</td></tr>
      </table>
    </div>
    ${historyRows ? `
    <div class="history-section">
      <h3>Transaction History</h3>
      <table class="items">
        <thead><tr><th>Date</th><th>Mode</th><th>Notes</th><th style="text-align:right">Amount</th></tr></thead>
        <tbody>${historyRows}</tbody>
      </table>
    </div>` : ''}
    <div style="margin-top:50px;display:flex;justify-content:space-between">
      <div style="text-align:center;width:200px;border-top:1px solid #333;padding-top:5px">Receiver Signature</div>
      <div style="text-align:center;width:200px;border-top:1px solid #333;padding-top:5px">Authorized Signature</div>
    </div>
  </div></body></html>`;
}


function BillingList({ user }) {
  const [billings,         setBillings]         = useState([]);
  const [filteredBillings, setFilteredBillings] = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [deleteConfirm,    setDeleteConfirm]    = useState(null);
  const [searchTerm,       setSearchTerm]       = useState('');
  const [statusFilter,     setStatusFilter]     = useState('all');
  const [viewBilling,      setViewBilling]      = useState(null);   // invoice detail dialog
  const [company,          setCompany]          = useState({ name: 'Renic Garments', address: '' });
  
  // Payment update state
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentUpdate, setPaymentUpdate] = useState({
    id: '',
    paymentStatus: 'pending',
    newEntries: [{ amount: '', paymentMode: 'Cash', notes: '' }]
  });

  const navigate = useNavigate();

  useEffect(() => { 
    fetchBillings(); 
    fetchSettings();
  }, []);
  useEffect(() => { filterBillings(); }, [billings, searchTerm, statusFilter]);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data.settings?.companyInfo) setCompany(res.data.settings.companyInfo);
    } catch (err) { console.error(err); }
  };

  const fetchBillings = async () => {
    try {
      setLoading(true);
      // Fetch ALL billings — the user filter was hiding all records because
      // billing records don't store userId. Filter by vendorName/invoice# in UI.
      const response = await api.get('/billings');
      setBillings(response.data.billings || []);
    } catch (err) {
      console.error('Error fetching billings:', err);
    } finally {
      setLoading(false);
    }
  };

  const filterBillings = () => {
    let f = billings;
    if (searchTerm) {
      const t = searchTerm.toLowerCase();
      f = f.filter(b =>
        (b.invoiceNumber || '').toLowerCase().includes(t) ||
        (b.challanNumber || '').toLowerCase().includes(t) ||
        (b.vendorName    || '').toLowerCase().includes(t)
      );
    }
    if (statusFilter !== 'all') f = f.filter(b => b.paymentStatus === statusFilter);
    setFilteredBillings(f);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/billings/${deleteConfirm}`);
      setBillings(billings.filter(b => b.id !== deleteConfirm));
      setDeleteConfirm(null);
    } catch (err) { console.error(err); }
  };

  // Print the invoice detail inline (opens browser print dialog)
  const handlePrintBilling = (billing, e) => {
    e?.stopPropagation();
    const html = buildInvoiceHTML(billing, company);
    let iframe = document.getElementById('__billing_print_frame__');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = '__billing_print_frame__';
      iframe.style.cssText = 'display:none;position:fixed;top:0;left:0;width:0;height:0;border:none;';
      document.body.appendChild(iframe);
    }
    iframe.srcdoc = html;
    iframe.onload = () => { iframe.contentWindow.print(); };
  };

  const handleDownloadInvoicePDF = (billing, e) => {
    e?.stopPropagation();
    const html = buildInvoiceHTML(billing, company);
    const win = window.open('', '_blank');
    if (!win) {
      alert("Popup blocked! Please allow popups to download the PDF.");
      return;
    }
    win.document.title = `Invoice_${billing.invoiceNumber}`;
    win.document.write(html);
    win.document.close();
    win.onload = () => { win.focus(); win.print(); };
  };


  const handleOpenPaymentUpdate = (billing) => {
    setPaymentUpdate({
      id: billing.id,
      paymentStatus: billing.paymentStatus || 'pending',
      newEntries: [{ amount: '', paymentMode: 'Cash', notes: '' }]
    });
    setPaymentDialogOpen(true);
  };

  const addPaymentRow = () => {
    setPaymentUpdate({
      ...paymentUpdate,
      newEntries: [...paymentUpdate.newEntries, { amount: '', paymentMode: 'Cash', notes: '' }]
    });
  };

  const handleUpdatePayment = async () => {
    try {
      const payload = {
        id: paymentUpdate.id,
        paymentStatus: paymentUpdate.paymentStatus,
        newPayments: paymentUpdate.newEntries.filter(e => parseFloat(e.amount) > 0)
      };
      await api.put(`/billings/${paymentUpdate.id}`, payload);
      setPaymentDialogOpen(false);
      fetchBillings();
    } catch (err) { console.error(err); }
  };

  const statusColor = (s) => ({
    completed: { bg: '#c8e6c9', color: '#2e7d32' },
    pending:   { bg: '#fff9c4', color: '#f57f17' },
    paid:      { bg: '#c8e6c9', color: '#2e7d32' },
    partial:   { bg: '#e3f2fd', color: '#1565c0' },
  }[s] || { bg: '#e0e0e0', color: '#424242' });

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ pb: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>Invoices</Typography>
        <Typography variant="body2" sx={{ color: '#666' }}>Manage and track all your invoices</Typography>
      </Box>

      {/* Action bar */}
      <Card sx={{ border: '1px solid #e0e0e0', mb: 3, p: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              placeholder="Search by invoice #, challan # or vendor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: '#999' }} /></InputAdornment>,
              }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px', backgroundColor: '#f8f9fa' } }}
            />
          </Grid>
          <Grid item xs={12} sm={6} sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
            <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchBillings}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
              Refresh
            </Button>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/create-billing')}
              sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
              New Invoice
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Status chips */}
      <Box sx={{ mb: 3, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {[
          { key: 'all',       label: 'All',       color: '#1565c0' },
          { key: 'pending',   label: 'Pending',   color: '#f57f17' },
          { key: 'completed', label: 'Completed', color: '#2e7d32' },
        ].map(f => (
          <Chip key={f.key} label={f.label} onClick={() => setStatusFilter(f.key)}
            variant={statusFilter === f.key ? 'filled' : 'outlined'}
            sx={{
              backgroundColor: statusFilter === f.key ? f.color : 'transparent',
              color: statusFilter === f.key ? 'white' : f.color,
              borderColor: f.color, fontWeight: 600,
            }}
          />
        ))}
      </Box>

      {/* Table */}
      {filteredBillings.length === 0 ? (
        <Card sx={{ border: '1px solid #e0e0e0', p: 4, textAlign: 'center' }}>
          <ReceiptIcon sx={{ fontSize: 48, color: '#ddd', mb: 1 }} />
          <Typography variant="h6" sx={{ color: '#999', mb: 1 }}>No invoices found</Typography>
          <Typography variant="body2" sx={{ color: '#bbb', mb: 2 }}>
            {searchTerm || statusFilter !== 'all' ? 'Try adjusting your filters' : 'Create a new invoice to get started'}
          </Typography>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/create-billing')}
            sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
            Create Invoice
          </Button>
        </Card>
      ) : (
        <TableContainer component={Card} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                {['Invoice #', 'Challan #', 'Vendor', 'Date', 'Subtotal', 'GST', 'Discount', 'Total', 'Paid', 'Pending', 'Status', 'Actions'].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 700, color: '#1a1a1a', whiteSpace: 'nowrap' }}
                    align={['Subtotal', 'GST', 'Discount', 'Total', 'Paid', 'Pending'].includes(h) ? 'right' : 'left'}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredBillings.map((b) => {
                const sc = statusColor(b.paymentStatus);
                return (
                  <TableRow key={b.id} sx={{ '&:hover': { backgroundColor: '#f8f9fa' }, borderBottom: '1px solid #e0e0e0' }}>
                    <TableCell sx={{ fontWeight: 600, color: '#1565c0' }}>{b.invoiceNumber}</TableCell>
                    <TableCell>{b.challanNumber || '—'}</TableCell>
                    <TableCell>{b.vendorName || '—'}</TableCell>
                    <TableCell>{fmtDate(b.createdAt)}</TableCell>
                    <TableCell align="right">{cur(b.subtotal)}</TableCell>
                    <TableCell align="right" sx={{ color: '#2e7d32' }}>
                      {b.gst > 0 ? `+${b.gst}%` : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ color: '#d32f2f' }}>
                      {b.discount > 0 ? `-${cur(b.discount)}` : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>{cur(b.totalAmount)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: '#2e7d32' }}>{cur(b.paidAmount || 0)}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: (b.totalAmount - (b.paidAmount || 0)) > 0 ? '#d32f2f' : '#2e7d32' }}>
                      {cur(b.totalAmount - (b.paidAmount || 0))}
                    </TableCell>
                    <TableCell>
                      <Chip label={b.paymentStatus} size="small"
                        sx={{ backgroundColor: sc.bg, color: sc.color, fontWeight: 600, textTransform: 'capitalize' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <IconButton size="small" onClick={() => setViewBilling(b)} title="View Invoice"
                          sx={{ color: '#1565c0', '&:hover': { backgroundColor: '#e3f2fd' } }}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handlePrintBilling(b)} title="Print"
                          sx={{ color: '#f57c00', '&:hover': { backgroundColor: '#fff3e0' } }}
                        >
                          <PrintIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={(e) => handleDownloadInvoicePDF(b, e)}
                          title="Download PDF"
                          sx={{ color: '#2e7d32', '&:hover': { backgroundColor: '#e8f5e9' } }}
                        >
                          <DownloadIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => handleOpenPaymentUpdate(b)} title="Update Payment"
                          sx={{ color: '#2e7d32', '&:hover': { backgroundColor: '#e8f5e9' } }}>
                          <PaymentsIcon fontSize="small" />
                        </IconButton>
                        <IconButton size="small" onClick={() => setDeleteConfirm(b.id)} title="Delete"
                          sx={{ color: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ── Invoice Detail / Print Dialog ── */}
      <Dialog
        open={!!viewBilling}
        onClose={() => setViewBilling(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: '12px' } }}
      >
        <DialogTitle sx={{ borderBottom: '1px solid #e0e0e0', pb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ReceiptIcon sx={{ color: '#1565c0' }} />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Invoice — {viewBilling?.invoiceNumber}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<PrintIcon />}
              onClick={(e) => handlePrintBilling(viewBilling, e)}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
            >
              Print
            </Button>
            <Button
              variant="outlined" color="warning" size="small" startIcon={<DownloadIcon />}
              onClick={(e) => handleDownloadInvoicePDF(viewBilling, e)}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
              Download PDF
            </Button>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ pt: 3 }} id="invoice-print-area">
          {viewBilling && (
            <Box>
              {/* Invoice header */}
              <Box sx={{ textAlign: 'center', mb: 3, pb: 2, borderBottom: '3px solid #1565c0' }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: '#1565c0', letterSpacing: 2 }}>
                  {viewBilling.paymentStatus === 'paid' ? 'PAYMENT RECEIPT' : 'TAX INVOICE'}
                </Typography>
                <Typography variant="body2" sx={{ color: '#555' }}>Renic Garments — Garment Distribution System</Typography>
              </Box>

              {/* Invoice meta */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1 }}>Invoice Number</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#1565c0' }}>{viewBilling.invoiceNumber}</Typography>
                  {viewBilling.challanNumber && (
                    <>
                      <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1, display: 'block', mt: 1 }}>Challan Number</Typography>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>{viewBilling.challanNumber}</Typography>
                    </>
                  )}
                  {viewBilling.quotationNumber && (
                    <>
                      <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1, display: 'block', mt: 1 }}>Quotation Number</Typography>
                      <Typography variant="body1" sx={{ fontWeight: 600 }}>{viewBilling.quotationNumber}</Typography>
                    </>
                  )}
                </Grid>
                <Grid item xs={6} sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" sx={{ color: '#888', textTransform: 'uppercase', letterSpacing: 1, display: 'block' }}>Invoice Date</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700, mb: 1 }}>{fmtDate(viewBilling.createdAt)}</Typography>
                  <Chip
                    label={viewBilling.paymentStatus}
                    sx={{
                      backgroundColor: statusColor(viewBilling.paymentStatus).bg,
                      color: statusColor(viewBilling.paymentStatus).color,
                      fontWeight: 700, textTransform: 'capitalize', fontSize: '0.85rem',
                    }}
                  />
                </Grid>
              </Grid>

              {/* Vendor */}
              <Box sx={{ mb: 3, p: 2, backgroundColor: '#f4f8fd', border: '1px solid #bbdefb', borderRadius: 2 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1565c0', mb: 1 }}>Billed To</Typography>
                <Typography variant="body2"><strong>Vendor:</strong>&nbsp;{viewBilling.vendorName || '—'}</Typography>
              </Box>

              {/* Items */}
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Items</Typography>
              <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px', mb: 3 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#1565c0' }}>
                      {['S.No', 'Product', 'Category', 'Qty', 'Type', 'Rate', 'Amount'].map(h => (
                        <TableCell key={h} sx={{ color: '#fff', fontWeight: 700 }}
                          align={['Qty', 'Rate', 'Amount'].includes(h) ? 'right' : 'left'}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(viewBilling.items || []).map((item, i) => (
                      <TableRow key={i} sx={{ backgroundColor: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                        <TableCell>{i + 1}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{item.productName}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>{item.category || '—'}</TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>{item.packagingType || '—'}</TableCell>
                        <TableCell align="right">{cur(item.rate)}</TableCell>
                        <TableCell align="right">{cur(item.amount ?? item.quantity * item.rate)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Amount summary */}
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
                <Paper variant="outlined" sx={{ minWidth: 280, borderRadius: '8px', overflow: 'hidden' }}>
                  <Table size="small">
                    <TableBody>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Subtotal</TableCell>
                        <TableCell align="right">{cur(viewBilling.subtotal)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>GST ({viewBilling.gst || 0}%)</TableCell>
                        <TableCell align="right" sx={{ color: '#2e7d32' }}>
                          +{cur((viewBilling.subtotal || 0) * (viewBilling.gst || 0) / 100)}
                        </TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Discount</TableCell>
                        <TableCell align="right" sx={{ color: '#d32f2f' }}>-{cur(viewBilling.discount)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Amount Paid</TableCell>
                        <TableCell align="right" sx={{ color: '#1565c0' }}>{cur(viewBilling.paidAmount)}</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600 }}>Total</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#1565c0', fontSize: '1rem' }}>
                          {cur(viewBilling.totalAmount)}
                        </TableCell>
                      </TableRow>
                      <TableRow sx={{ backgroundColor: '#e3f2fd' }}>
                        <TableCell sx={{ fontWeight: 800, color: '#c62828' }}>Balance Due</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 800, color: '#c62828' }}>{cur(viewBilling.totalAmount - viewBilling.paidAmount)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </Paper>
              </Box>

              {/* Payment History Table in PDF/Print */}
              {viewBilling.paymentHistory?.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>Transaction History</Typography>
                  <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                          <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Mode</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Notes</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>Amount</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {viewBilling.paymentHistory.map((ph, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{fmtDate(ph.date)}</TableCell>
                            <TableCell>{ph.paymentMode}</TableCell>
                            <TableCell>{ph.notes || '—'}</TableCell>
                            <TableCell align="right">{cur(ph.amount)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}

              {viewBilling.notes && (
                <Box sx={{ p: 2, backgroundColor: '#fffde7', border: '1px solid #ffe082', borderRadius: 1, mb: 2 }}>
                  <Typography variant="body2"><strong>Notes:</strong>&nbsp;{viewBilling.notes}</Typography>
                </Box>
              )}

              {/* Signatures */}
              <Grid container spacing={4} sx={{ mt: 3, pt: 2, borderTop: '1px solid #ddd' }}>
                {['Receiver Signature', 'Company Signature'].map(label => (
                  <Grid item xs={6} key={label} sx={{ textAlign: 'center' }}>
                    <Box sx={{ height: 50, borderBottom: '1px solid #aaa', mb: 1, mx: 4 }} />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{label}</Typography>
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: '1px solid #e0e0e0', gap: 1, '@media print': { display: 'none' } }}>
          <Button onClick={() => setViewBilling(null)} variant="outlined"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Update Payment Dialog ── */}
      <Dialog open={paymentDialogOpen} onClose={() => setPaymentDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Update Payment</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Stack spacing={3} sx={{ mt: 1 }}>
            {paymentUpdate.newEntries.map((entry, index) => (
              <Grid container spacing={2} key={index} alignItems="center">
                <Grid item xs={5}>
                  <TextField
                    fullWidth label="Amount (₹)" type="number" size="small"
                    value={entry.amount}
                    onChange={(e) => {
                      const updated = [...paymentUpdate.newEntries];
                      updated[index].amount = e.target.value;
                      setPaymentUpdate({ ...paymentUpdate, newEntries: updated });
                    }}
                  />
                </Grid>
                <Grid item xs={7}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Mode</InputLabel>
                    <Select
                      value={entry.paymentMode}
                      label="Mode"
                      onChange={(e) => {
                        const updated = [...paymentUpdate.newEntries];
                        updated[index].paymentMode = e.target.value;
                        setPaymentUpdate({ ...paymentUpdate, newEntries: updated });
                      }}
                    >
                      <MenuItem value="Cash">Cash</MenuItem>
                      <MenuItem value="UPI / PhonePe / GPay">UPI / PhonePe / GPay</MenuItem>
                      <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            ))}
            <Button size="small" startIcon={<AddIcon />} onClick={addPaymentRow} sx={{ alignSelf: 'flex-start' }}>
              Add Another Mode
            </Button>
            
            <Divider />

            <FormControl fullWidth>
              <InputLabel>Overall Status</InputLabel>
              <Select
                value={paymentUpdate.paymentStatus}
                onChange={(e) => setPaymentUpdate({ ...paymentUpdate, paymentStatus: e.target.value })}
                label="Overall Status"
              >
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="partial">Partial</MenuItem>
                <MenuItem value="paid">Fully Paid</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setPaymentDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleUpdatePayment} variant="contained">Update</Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Invoice</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography>Are you sure you want to delete this invoice? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setDeleteConfirm(null)} variant="outlined"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>Cancel</Button>
          <Button onClick={handleDelete} variant="contained" color="error"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default BillingList;
