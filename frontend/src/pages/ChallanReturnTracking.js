import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box, Card, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Select, MenuItem, FormControl, InputLabel,
  Chip, Alert, CircularProgress, Grid, Paper, Divider, InputAdornment, IconButton,
  Stack, Tooltip,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import HistoryIcon from '@mui/icons-material/History';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import TimelineIcon from '@mui/icons-material/Timeline';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';
import { printReturnedChallanBarcodes } from '../utils/barcodeHelper';
import QrCode2Icon from '@mui/icons-material/QrCode2';

// ── helpers ───────────────────────────────────────────────────────────────────
const toInputDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

const fmtDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const cur = (n) =>
  '₹' + parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ── build the Return Report HTML document ───────────────────────────────────
function buildReturnDocHTML(challan, company, categories = []) {
  const itemRows = challan.items.map((item, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#fafafa'}">
      <td>${i + 1}</td>
      <td style="font-weight:600">${item.productName || ''}</td>
      <td>${getCategoryDisplayName(item.category, categories) || '—'}</td>
      <td style="text-align:right">${item.quantity}</td>
      <td style="text-transform:capitalize">${item.packagingType || '—'}</td>
      <td style="text-align:right">${cur(item.rate)}</td>
      <td style="text-align:right;font-weight:600">${cur(item.amount ?? item.quantity * item.rate)}</td>
    </tr>`).join('');

  const historyRows = (challan.returnHistory || []).map((h, i) => `
    <tr style="background:${i % 2 === 0 ? '#fff' : '#fafafa'}">
      <td>${i + 1}</td>
      <td>${h.collectionDate ? fmtDate(h.collectionDate) : fmtDate(h.updatedAt)}</td>
      <td style="text-align:right;font-weight:600;color:#1565c0">${h.collectedThisSession ?? h.returnedQuantity ?? 0} pcs</td>
      <td style="text-align:right">${h.returnedQuantity ?? 0} pcs</td>
      <td style="text-align:center">${h.isLate ? '<span style="color:#c62828">Late</span>' : '<span style="color:#2e7d32">On Time</span>'}</td>
      <td>${h.notes || '—'}</td>
    </tr>`).reverse().join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Return Tracking - ${challan.challanNumber}</title>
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
    .summary-box{display:flex;justify-content:space-around;background:#f4f8fd;border:1px solid #bbdefb;border-radius:6px;padding:14px;margin-bottom:16px;text-align:center}
    .summary-item .label{font-size:10px;color:#888;text-transform:uppercase;margin-bottom:4px;display:block}
    .summary-item .val{font-size:16px;font-weight:700;color:#1565c0}
    table{width:100%;border-collapse:collapse;margin-bottom:18px}
    th,td{border:1px solid #ccc;padding:7px 10px;font-size:11px}
    th{background:#1565c0;color:#fff;font-weight:700;text-align:left}
    .section-title{font-size:13px;font-weight:700;margin-bottom:8px;color:#1565c0;text-transform:uppercase;border-left:4px solid #1565c0;padding-left:8px}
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
    <h1>RETURN TRACKING REPORT</h1>
    <p>${company.name || 'Renic Garments'} — ${company.tagline || 'Garment Distribution System'}</p>
  </div>
  <div class="summary-box">
    <div class="summary-item"><span class="label">Total Quantity</span><div class="val">${challan.totalQuantity} pcs</div></div>
    <div class="summary-item"><span class="label">Total Returned</span><div class="val" style="color:#2e7d32">${challan.returnedQuantity || 0} pcs</div></div>
    <div class="summary-item"><span class="label">Remaining</span><div class="val" style="color:#c62828">${challan.totalQuantity - (challan.returnedQuantity || 0)} pcs</div></div>
  </div>
  <div class="section-title">Items Dispatched</div>
  <table><thead><tr><th>S.No</th><th>Product Name</th><th>Category</th><th style="text-align:right">Qty</th><th>Type</th><th style="text-align:right">Rate</th><th style="text-align:right">Amount</th></tr></thead><tbody>${itemRows}</tbody></table>
  <div class="section-title">Collection History</div>
  <table><thead><tr><th>#</th><th>Date</th><th style="text-align:right">Collected</th><th style="text-align:right">Cumulative</th><th style="text-align:center">Timing</th><th>Notes</th></tr></thead><tbody>${historyRows || '<tr><td colspan="6" style="text-align:center">No collections recorded yet.</td></tr>'}</tbody></table>
</div>
</body>
</html>`;
}

const statusStyle = (s) => ({
  fully_returned:    { bg: '#c8e6c9', color: '#2e7d32' },
  partially_returned:{ bg: '#fff9c4', color: '#f57f17' },
  not_returned:      { bg: '#ffcdd2', color: '#c62828' },
}[s] || { bg: '#e0e0e0', color: '#424242' });

// ── History panel (reused in both dialogs) ────────────────────────────────────
function ReturnHistoryPanel({ history }) {
  if (!history || history.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 3 }}>
        <Typography variant="body2" sx={{ color: '#999' }}>No collection history yet.</Typography>
      </Box>
    );
  }

  return (
    <Stack spacing={0} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px', overflow: 'hidden' }}>
      {/* header row */}
      <Box sx={{
        display: 'grid',
        gridTemplateColumns: '1fr 80px 100px 90px 1fr',
        px: 2, py: 1,
        backgroundColor: '#1565c0',
        gap: 1,
      }}>
        {['Collection Date', 'Collected', 'Total So Far', 'Status', 'Notes'].map(h => (
          <Typography key={h} variant="caption" sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>
            {h}
          </Typography>
        ))}
      </Box>

      {/* data rows — newest first */}
      {[...history].reverse().map((h, idx) => {
        const collected = h.collectedThisSession ?? h.returnedQuantity ?? 0;
        const cumulative = h.returnedQuantity ?? 0;
        const ss = statusStyle(h.returnStatus);
        return (
          <Box
            key={h.id || idx}
            sx={{
              display: 'grid',
              gridTemplateColumns: '1fr 80px 100px 90px 1fr',
              px: 2, py: 1.2,
              gap: 1,
              alignItems: 'center',
              backgroundColor: idx % 2 === 0 ? '#fff' : '#f8f9fa',
              borderTop: '1px solid #e0e0e0',
            }}
          >
            {/* Date + late badge */}
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {h.collectionDate ? fmtDate(h.collectionDate) : fmtDate(h.updatedAt)}
              </Typography>
              <Typography
                variant="caption"
                sx={{ color: h.isLate ? '#d32f2f' : '#2e7d32', fontWeight: 700 }}
              >
                {h.isLate ? '⚠ Late' : '✓ On Time'}
              </Typography>
            </Box>

            {/* Collected this session */}
            <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565c0' }}>
              {collected} pcs
            </Typography>

            {/* Cumulative total */}
            <Typography variant="body2" sx={{ fontWeight: 600, color: '#555' }}>
              {cumulative} pcs
            </Typography>

            {/* Status chip */}
            <Chip
              label={h.returnStatus.replace(/_/g, ' ')}
              size="small"
              sx={{
                height: 20,
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'capitalize',
                backgroundColor: ss.bg,
                color: ss.color,
              }}
            />

            {/* Notes */}
            <Typography
              variant="caption"
              sx={{ color: '#777', fontStyle: h.notes ? 'normal' : 'italic' }}
            >
              {h.notes || '—'}
            </Typography>
          </Box>
        );
      })}
    </Stack>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
function ChallanReturnTracking({ user }) {
  const [challans,         setChallans]         = useState([]);
  const [filteredChallans, setFilteredChallans] = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [searchTerm,       setSearchTerm]       = useState('');
  const [statusFilter,     setStatusFilter]     = useState('all');
  const [company,          setCompany]          = useState({ name: 'Renic Garments', tagline: 'Garment Distribution System' });
  const [overdueChallans,  setOverdueChallans]  = useState([]);
  const [stats,            setStats]            = useState({ notReturned: 0, partiallyReturned: 0, fullyReturned: 0 });

  // ── Update dialog ──
  const [editingChallan,  setEditingChallan]  = useState(null);
  const [editDialogOpen,  setEditDialogOpen]  = useState(false);
  const [collectedNow,    setCollectedNow]    = useState('');
  const [returnStatus,    setReturnStatus]    = useState('partially_returned');
  const [updateDate,      setUpdateDate]      = useState('');
  const [notes,           setNotes]           = useState('');
  const [saving,          setSaving]          = useState(false);
  const [saveError,       setSaveError]       = useState('');

  // ── History dialog ──
  const [historyTarget,    setHistoryTarget]   = useState(null);   // challan whose history we're viewing
  const [historyDialogOpen,setHistoryDialogOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Run migration first to fix any old challans missing returnHistory
    api.post('/admin/migrate-history').catch(() => {});
    fetchSettings();
    fetchChallans();
    fetchOverdueChallans();
  }, []);

  useEffect(() => {
    if (location.state?.editChallanId && challans.length > 0) {
      const target = challans.find(c => c.id === location.state.editChallanId);
      if (target && target.returnStatus !== 'fully_returned') {
        openEditDialog(target);
        navigate(location.pathname, { replace: true });
      }
    }
  }, [location.state, challans]);

  useEffect(() => { filterChallans(); }, [challans, searchTerm, statusFilter]);

  const fetchSettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data.settings?.companyInfo) setCompany(res.data.settings.companyInfo);
    } catch (err) { console.error(err); }
  };

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const res = await api.get('/challans');
      if (res.data.success) {
        const all = res.data.challans || [];
        setChallans(all);
        setStats({
          notReturned:        all.filter(c => c.returnStatus === 'not_returned' && c.status !== 'closed').length,
          partiallyReturned:  all.filter(c => c.returnStatus === 'partially_returned').length,
          fullyReturned:      all.filter(c => c.returnStatus === 'fully_returned').length,
        });
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchOverdueChallans = async () => {
    try {
      const res = await api.get('/challans/overdue/list');
      if (res.data.success) setOverdueChallans(res.data.overdueChallans || []);
    } catch (err) { console.error(err); }
  };

  const filterChallans = () => {
    let f = challans;
    if (searchTerm) f = f.filter(c =>
      c.challanNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.vendorName.toLowerCase().includes(searchTerm.toLowerCase())
    );
    if (statusFilter !== 'all') f = f.filter(c => c.returnStatus === statusFilter);
    setFilteredChallans(f);
  };

  // ── Open update dialog ────────────────────────────────────────────────────
  const openEditDialog = (challan) => {
    setEditingChallan(challan);
    setCollectedNow('');
    setReturnStatus(
      challan.returnStatus === 'fully_returned' ? 'fully_returned' : 'partially_returned'
    );
    setUpdateDate(toInputDate(new Date()));
    setNotes('');
    setSaveError('');
    setEditDialogOpen(true);
  };

  // ── Open history dialog ───────────────────────────────────────────────────
  const openHistoryDialog = (challan, e) => {
    e?.stopPropagation();
    setHistoryTarget(challan);
    setHistoryDialogOpen(true);
  };

  // ── Derived values for update dialog ─────────────────────────────────────
  const alreadyReturned = editingChallan?.returnedQuantity || 0;
  const totalQty        = editingChallan?.totalQuantity    || 0;
  const remaining       = totalQty - alreadyReturned;
  const thisSession     = parseInt(collectedNow) || 0;
  const newTotal        = alreadyReturned + thisSession;
  const newRemaining    = totalQty - newTotal;

  const handleCollectedChange = (val) => {
    setCollectedNow(val);
    const qty = parseInt(val) || 0;
    if (qty + alreadyReturned >= totalQty) setReturnStatus('fully_returned');
    else if (qty > 0)                      setReturnStatus('partially_returned');
    else                                   setReturnStatus('not_returned');
  };

  const handleStatusChange = (val) => {
    setReturnStatus(val);
    if (val === 'fully_returned') setCollectedNow(String(remaining));
    else if (val === 'not_returned') setCollectedNow('0');
  };

  const handleSaveReturn = async () => {
    setSaveError('');
    if (thisSession <= 0 && returnStatus !== 'not_returned') {
      setSaveError('Please enter the quantity collected this time.'); return;
    }
    if (newTotal > totalQty) {
      setSaveError(`Total returned (${newTotal}) cannot exceed total quantity (${totalQty}).`); return;
    }
    if (!updateDate) { setSaveError('Please select a collection date.'); return; }

    setSaving(true);
    try {
      const res = await api.put(`/challans/${editingChallan.id}/return-status`, {
        returnStatus,
        returnedQuantity:     newTotal,
        returnNotes:          notes,
        collectedThisSession: thisSession,
        collectionDate:       updateDate,
      });
      if (res.data.success) {
        fetchChallans(); fetchOverdueChallans();
        setEditDialogOpen(false);
        setEditingChallan(null);
      }
    } catch (err) {
      setSaveError(err.response?.data?.error || 'Failed to update return status.');
    } finally { setSaving(false); }
  };

  const handlePrintReturn = (challan) => {
    const html = buildReturnDocHTML(challan, company);
    let iframe = document.getElementById('__return_print_frame__');
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.id = '__return_print_frame__';
      iframe.style.cssText = 'display:none;position:fixed;top:0;left:0;width:0;height:0;border:none;';
      document.body.appendChild(iframe);
    }
    iframe.srcdoc = html;
    iframe.onload = () => { iframe.contentWindow.print(); };
  };

  const handleDownloadReturnPDF = (challan) => {
    const html = buildReturnDocHTML(challan, company);
    const win = window.open('', '_blank', 'width=850,height=1100');
    win.document.write(html);
    win.document.close();
    win.onload = () => { win.focus(); win.print(); };
  };

  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ pb: 2 }}>
      {/* Header */}
      <Box sx={{ mb: 1.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f1111' }}>
          Challan Return Tracking
        </Typography>
        <Typography variant="caption" sx={{ color: '#565959' }}>
          Track and manage challan returns. Click <strong>History</strong> on any row to see all collections.
        </Typography>
      </Box>

      {/* Stats */}
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          { label: 'Not Returned',       value: stats.notReturned,       color: '#c40000' },
          { label: 'Partially Returned', value: stats.partiallyReturned, color: '#b12704' },
          { label: 'Fully Returned',     value: stats.fullyReturned,     color: '#007600' },
          { label: 'Overdue Items',       value: overdueChallans.length,  color: '#007185' },
        ].map(s => (
          <Grid item xs={6} sm={3} key={s.label}>
            <Card sx={{ border: '1px solid #d5d9d9', p: 1.2, borderLeft: `4px solid ${s.color}` }}>
              <Typography variant="caption" sx={{ color: '#565959', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem', display: 'block' }}>{s.label}</Typography>
              <Typography variant="h6" sx={{ fontWeight: 800, color: s.color, mt: 0.2 }}>{s.value}</Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      {overdueChallans.length > 0 && (
        <Alert severity="warning" sx={{ mb: 1.5, py: 0.5, borderRadius: '4px' }}>
          <strong>{overdueChallans.length} challan(s) are overdue!</strong> Please follow up with vendors for return.
        </Alert>
      )}

      {/* Search */}
      <Card sx={{ border: '1px solid #d5d9d9', mb: 1.5, p: 1.5 }}>
        <Grid container spacing={1.5} alignItems="center">
          <Grid item xs={12} sm={8}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by challan # or vendor name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: '#565959' }} /></InputAdornment>,
              }}
              sx={{ '& .MuiOutlinedInput-root': { height: '32px' } }}
            />
          </Grid>
          <Grid item xs={12} sm={4} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
            <Button
              variant="outlined" startIcon={<RefreshIcon />}
              onClick={() => { fetchChallans(); fetchOverdueChallans(); }}
              size="small"
              sx={{ color: '#565959', borderColor: '#d5d9d9' }}
            >
              Refresh
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Status chips */}
      <Box sx={{ mb: 3, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {[
          { key: 'all',                label: 'All',                color: '#1565c0' },
          { key: 'not_returned',       label: 'Not Returned',       color: '#c62828' },
          { key: 'partially_returned', label: 'Partially Returned', color: '#f57f17' },
          { key: 'fully_returned',     label: 'Fully Returned',     color: '#2e7d32' },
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

      {/* Main table */}
      {filteredChallans.length === 0 ? (
        <Card sx={{ border: '1px solid #e0e0e0', p: 4, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ color: '#999', mb: 1 }}>No challans found</Typography>
          <Typography variant="body2" sx={{ color: '#bbb' }}>
            {searchTerm || statusFilter !== 'all' ? 'Try adjusting your filters' : 'All challans are up to date'}
          </Typography>
        </Card>
      ) : (
        <TableContainer component={Card} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                {['Challan #','Vendor','Created','Return Date','Total Qty','Returned','Remaining','Status','Overdue','Actions'].map(h => (
                  <TableCell key={h} sx={{ fontWeight: 700, color: '#1a1a1a', whiteSpace: 'nowrap' }}
                    align={['Total Qty','Returned','Remaining','Overdue'].includes(h) ? 'center' : 'left'}
                  >{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredChallans.map((challan) => {
                const sc  = statusStyle(challan.returnStatus);
                const ret = challan.returnedQuantity || 0;
                const rem = challan.totalQuantity - ret;
                const hasHistory = challan.returnHistory && challan.returnHistory.length > 0;
                return (
                  <TableRow key={challan.id}
                    sx={{
                      cursor: challan.returnStatus !== 'fully_returned' ? 'pointer' : 'default',
                      '&:hover': { backgroundColor: '#f8f9fa' },
                      borderBottom: '1px solid #e0e0e0',
                      backgroundColor: challan.isOverdue ? '#fff5f5' : 'transparent',
                    }}
                    onClick={() => { if (challan.returnStatus !== 'fully_returned') openEditDialog(challan); }}
                  >
                    <TableCell sx={{ fontWeight: 600, color: '#1565c0' }}>{challan.challanNumber}</TableCell>
                    <TableCell>{challan.vendorName}</TableCell>
                    <TableCell>{fmtDate(challan.createdAt)}</TableCell>
                    <TableCell sx={{ color: challan.isOverdue ? '#c62828' : 'inherit', fontWeight: challan.isOverdue ? 700 : 400 }}>
                      {fmtDate(challan.returnDate)}
                    </TableCell>
                    <TableCell align="center">{challan.totalQuantity}</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600, color: '#1565c0' }}>
                      {challan.returnStatus === 'fully_returned' ? challan.totalQuantity : ret}
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 600, color: rem === 0 ? '#2e7d32' : '#c62828' }}>
                      {rem}
                    </TableCell>
                    <TableCell>
                      <Chip label={challan.returnStatus.replace(/_/g,' ')} size="small"
                        sx={{ backgroundColor: sc.bg, color: sc.color, fontWeight: 600, textTransform: 'capitalize' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      {challan.daysOverdue > 0
                        ? <Chip label={`${challan.daysOverdue}d`} size="small" color="error" variant="outlined" />
                        : <Typography variant="body2" sx={{ color: '#999' }}>—</Typography>}
                    </TableCell>
                    <TableCell align="left" onClick={e => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                        {/* History button — always visible */}
                        <Tooltip title={hasHistory ? 'View Collection History' : 'No history yet'}>
                          <span>
                            <Button
                              size="small"
                              variant={hasHistory ? 'contained' : 'outlined'}
                              startIcon={<HistoryIcon />}
                              onClick={(e) => openHistoryDialog(challan, e)}
                              sx={{
                                textTransform: 'none',
                                fontWeight: 600,
                                borderRadius: '6px',
                                fontSize: '0.75rem',
                                minWidth: 'auto',
                                px: 1,
                                backgroundColor: hasHistory ? '#e8f5e9' : 'transparent',
                                color: hasHistory ? '#2e7d32' : '#999',
                                borderColor: hasHistory ? '#81c784' : '#ccc',
                                '&:hover': { backgroundColor: hasHistory ? '#c8e6c9' : '#f5f5f5' },
                              }}
                            >
                              History {hasHistory ? `(${challan.returnHistory.length})` : ''}
                            </Button>
                          </span>
                        </Tooltip>

                        {/* Update button */}
                        {challan.returnStatus !== 'fully_returned' ? (
                          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                            <Button size="small" variant="outlined" startIcon={<EditIcon />}
                              onClick={() => openEditDialog(challan)}
                              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '6px', fontSize: '0.75rem', px: 1 }}
                            >
                              Update
                            </Button>
                            {challan.returnStatus === 'partially_returned' && (
                              <Tooltip title="Print Barcode Labels for Returned Items">
                                <IconButton size="small" onClick={() => printReturnedChallanBarcodes(challan, company)} sx={{ color: '#007185' }}>
                                  <QrCode2Icon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Box>
                        ) : (
                          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                            <Tooltip title="Print Barcode Labels">
                              <IconButton size="small" onClick={() => printReturnedChallanBarcodes(challan, company)} sx={{ color: '#007185' }}>
                                <QrCode2Icon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Print History Report">
                              <IconButton size="small" onClick={() => handlePrintReturn(challan)} sx={{ color: '#f57c00' }}>
                                <PrintIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Download History PDF">
                              <IconButton size="small" onClick={() => handleDownloadReturnPDF(challan)} sx={{ color: '#2e7d32' }}>
                                <DownloadIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Typography variant="caption" sx={{ color: '#007600', fontStyle: 'italic', whiteSpace: 'nowrap', fontWeight: 700 }}>
                              Fully Returned
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          HISTORY DIALOG  — read-only, full table view
      ══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={historyDialogOpen}
        onClose={() => setHistoryDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: '12px' } }}
      >
        <DialogTitle sx={{ borderBottom: '1px solid #e0e0e0', pb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <TimelineIcon sx={{ color: '#1565c0', fontSize: 24 }} />
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', lineHeight: 1.2 }}>
                Collection History — {historyTarget?.challanNumber}
              </Typography>
              <Typography variant="caption" sx={{ color: '#666' }}>
                {historyTarget?.vendorName} &nbsp;·&nbsp; Total Qty: {historyTarget?.totalQuantity}
                &nbsp;·&nbsp; Returned: {historyTarget?.returnedQuantity || 0}
                &nbsp;·&nbsp; Remaining: {(historyTarget?.totalQuantity || 0) - (historyTarget?.returnedQuantity || 0)}
              </Typography>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ pt: 2.5, pb: 1 }}>
          {/* Summary strip */}
          {historyTarget && (
            <Box sx={{
              display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2.5, p: 2,
              backgroundColor: '#f4f8fd', borderRadius: 2, border: '1px solid #bbdefb',
            }}>
              {[
                { label: 'Challan Date',   value: fmtDate(historyTarget.createdAt),  color: '#333' },
                { label: 'Expected Return',value: fmtDate(historyTarget.returnDate), color: '#c62828' },
                { label: 'Total Qty',      value: historyTarget.totalQuantity,       color: '#333' },
                { label: 'Total Returned', value: historyTarget.returnedQuantity || 0, color: '#1565c0' },
                { label: 'Remaining',      value: (historyTarget.totalQuantity||0) - (historyTarget.returnedQuantity||0), color: '#c62828' },
                { label: 'Collections',    value: historyTarget.returnHistory?.length || 0, color: '#2e7d32' },
              ].map(({ label, value, color }) => (
                <Box key={label} sx={{ textAlign: 'center', flex: '1 1 80px' }}>
                  <Typography variant="caption" sx={{ color: '#888', display: 'block' }}>{label}</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 700, color }}>{value}</Typography>
                </Box>
              ))}
            </Box>
          )}

          {/* History table */}
          <ReturnHistoryPanel history={historyTarget?.returnHistory} />
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: '1px solid #e0e0e0', gap: 1 }}>
          {historyTarget && (
            <>
              <Button
                variant="outlined"
                startIcon={<PrintIcon />}
                onClick={() => handlePrintReturn(historyTarget)}
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
              >
                Print Report
              </Button>
              <Button
                variant="outlined"
                color="warning"
                startIcon={<DownloadIcon />}
                onClick={() => handleDownloadReturnPDF(historyTarget)}
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
              >
                Download PDF
              </Button>
            </>
          )}
          {historyTarget && historyTarget.returnStatus !== 'fully_returned' && (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => { setHistoryDialogOpen(false); openEditDialog(historyTarget); }}
              sx={{
                background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                textTransform: 'none', fontWeight: 600, borderRadius: '8px',
              }}
            >
              Update Return
            </Button>
          )}
          <Button
            onClick={() => setHistoryDialogOpen(false)} variant="outlined"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════════
          UPDATE DIALOG
      ══════════════════════════════════════════════════════════════════ */}
      <Dialog
        open={editDialogOpen}
        onClose={() => !saving && setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: '12px' } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#1a1a1a', borderBottom: '1px solid #e0e0e0' }}>
          Update Return — {editingChallan?.challanNumber}
        </DialogTitle>

        <DialogContent sx={{ pt: 2 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>

            {/* Summary strip */}
            {editingChallan && (
              <Box sx={{
                display: 'flex', gap: 2, flexWrap: 'wrap', p: 1.5,
                backgroundColor: '#f4f8fd', borderRadius: 2, border: '1px solid #bbdefb',
              }}>
                {[
                  { label: 'Total Qty',        value: totalQty,        color: '#333' },
                  { label: 'Already Returned', value: alreadyReturned, color: '#1565c0' },
                  { label: 'Remaining',        value: remaining,       color: '#c62828' },
                ].map(({ label, value, color }) => (
                  <Box key={label} sx={{ textAlign: 'center', flex: 1, minWidth: 80 }}>
                    <Typography variant="caption" sx={{ color: '#888' }}>{label}</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color }}>{value}</Typography>
                  </Box>
                ))}
              </Box>
            )}

            {/* Qty field */}
            <TextField
              fullWidth
              label={`Quantity Collected Now (max ${remaining})`}
              type="number"
              value={collectedNow}
              onChange={(e) => handleCollectedChange(e.target.value)}
              inputProps={{ min: 0 }}
              helperText={
                thisSession > 0
                  ? `After this update: ${newTotal} returned, ${newRemaining < 0 ? '⚠ exceeds total' : newRemaining + ' remaining'}`
                  : 'Enter how many pieces you are collecting right now'
              }
              FormHelperTextProps={{ sx: { color: newRemaining < 0 ? 'error.main' : 'text.secondary' } }}
            />

            {/* Status */}
            <FormControl fullWidth>
              <InputLabel>Return Status</InputLabel>
              <Select value={returnStatus} onChange={(e) => handleStatusChange(e.target.value)} label="Return Status">
                <MenuItem value="not_returned">Not Returned</MenuItem>
                <MenuItem value="partially_returned">Partially Returned</MenuItem>
                <MenuItem value="fully_returned">Fully Returned</MenuItem>
              </Select>
            </FormControl>

            {/* Two date fields */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Expected Return Date" type="date"
                  value={editingChallan?.returnDate ? toInputDate(editingChallan.returnDate) : ''}
                  InputLabelProps={{ shrink: true }}
                  InputProps={{ readOnly: true }}
                  disabled
                  helperText="Set when challan was created"
                  sx={{
                    '& .MuiInputBase-input.Mui-disabled': { WebkitTextFillColor: '#555', fontWeight: 600 },
                    '& .MuiOutlinedInput-root.Mui-disabled': { backgroundColor: '#f5f5f5' },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Collection Date" type="date"
                  value={updateDate}
                  onChange={(e) => setUpdateDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  helperText="Date you are collecting items"
                />
              </Grid>
            </Grid>

            {/* Notes */}
            <TextField
              fullWidth label="Notes (optional)" multiline rows={2}
              value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes about this collection..."
            />

            {saveError && <Alert severity="error" sx={{ borderRadius: '8px' }}>{saveError}</Alert>}

            {/* Inline history preview (last 3 entries) */}
            {editingChallan?.returnHistory && editingChallan.returnHistory.length > 0 && (
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <HistoryIcon sx={{ fontSize: 16, color: '#1565c0' }} />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#1a1a1a' }}>
                      Previous Collections ({editingChallan.returnHistory.length})
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    variant="text"
                    onClick={() => { setEditDialogOpen(false); openHistoryDialog(editingChallan); }}
                    sx={{ textTransform: 'none', fontSize: '0.75rem', color: '#1565c0' }}
                  >
                    View All →
                  </Button>
                </Box>
                <Divider sx={{ mb: 1 }} />

                {/* Show last 3 entries compact */}
                <Stack spacing={0} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px', overflow: 'hidden' }}>
                  {[...editingChallan.returnHistory].reverse().slice(0, 3).map((h, idx) => {
                    const collected = h.collectedThisSession ?? h.returnedQuantity ?? 0;
                    const ss = statusStyle(h.returnStatus);
                    return (
                      <Box key={h.id || idx} sx={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        px: 1.5, py: 1,
                        borderTop: idx > 0 ? '1px solid #e0e0e0' : 'none',
                        backgroundColor: idx % 2 === 0 ? '#fff' : '#f8f9fa',
                      }}>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            Collected: <span style={{ color: '#1565c0' }}>{collected} pcs</span>
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#888' }}>
                            {h.notes || '—'}
                          </Typography>
                        </Box>
                        <Box sx={{ textAlign: 'right' }}>
                          <Typography variant="caption" sx={{ color: '#555', display: 'block' }}>
                            {h.collectionDate ? fmtDate(h.collectionDate) : fmtDate(h.updatedAt)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: h.isLate ? '#d32f2f' : '#2e7d32', fontWeight: 700 }}>
                            {h.isLate ? 'Late' : 'On Time'}
                          </Typography>
                        </Box>
                      </Box>
                    );
                  })}
                  {editingChallan.returnHistory.length > 3 && (
                    <Box sx={{ textAlign: 'center', py: 0.5, backgroundColor: '#f0f7ff' }}>
                      <Typography variant="caption" sx={{ color: '#1565c0' }}>
                        +{editingChallan.returnHistory.length - 3} more — click "View All"
                      </Typography>
                    </Box>
                  )}
                </Stack>
              </Box>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1, borderTop: '1px solid #e0e0e0' }}>
          <Button onClick={() => setEditDialogOpen(false)} variant="outlined" disabled={saving}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
            Cancel
          </Button>
          <Button onClick={handleSaveReturn} variant="contained"
            disabled={saving || newTotal > totalQty}
            sx={{
              background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
              textTransform: 'none', fontWeight: 600, borderRadius: '8px', minWidth: 130,
            }}>
            {saving ? <CircularProgress size={18} sx={{ color: 'white' }} /> : 'Save Update'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ChallanReturnTracking;
