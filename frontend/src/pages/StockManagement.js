import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Card, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, Chip, CircularProgress, Grid,
  TextField, InputAdornment, IconButton, Tooltip, Tabs, Tab,
  Autocomplete, Alert, Divider, Paper, Stack
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteIcon from '@mui/icons-material/Delete';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import BarChartIcon from '@mui/icons-material/BarChart';
import AddBoxIcon from '@mui/icons-material/AddBox';
import api from '../utils/api';
import { printStockRecordBarcodes } from '../utils/barcodeHelper';

import { useSnackbar } from '../context/SnackbarContext';

// ── helpers ────────────────────────────────────────────────────────────────────
const fmtDate = d => {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt) ? '—' : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const STATUS_COLOR = {
  confirmed: 'success',
  draft:     'warning'
};

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null;
}

// ─────────────────────────────────────────────────────────────────────────────
export default function StockManagement({ user }) {
  const [tab,            setTab]            = useState(0);
  const [challans,       setChallans]       = useState([]);
  const [stocks,         setStocks]         = useState([]);
  const [report,         setReport]         = useState(null);
  const [company,        setCompany]        = useState({});
  const [stockConfig,    setStockConfig]    = useState({ skuMode: 'piece', bulkSize: 12, skuPrefix: 'RG', skuPadLength: 4 });
  const [loading,        setLoading]        = useState(true);
  const [creating,       setCreating]       = useState(false);
  const [search,         setSearch]         = useState('');
  const [selectedChallan,setSelectedChallan]= useState(null);
  const [preview,        setPreview]        = useState(null); // { totalLabels, breakdown }
  const showSnackbar = useSnackbar();

  // ── fetch ──────────────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [challanRes, stockRes, reportRes, settingsRes] = await Promise.all([
        api.get('/challans'),
        api.get('/stock'),
        api.get('/stock/report'),
        api.get('/settings')
      ]);

      // Only challans with at least partial return
      const returned = (challanRes.data.challans || []).filter(
        c => c.returnStatus === 'partially_returned' || c.returnStatus === 'fully_returned'
      );
      setChallans(returned);
      setStocks(stockRes.data.data || []);
      setReport(reportRes.data);

      if (settingsRes.data.success) {
        const s = settingsRes.data.settings;
        setCompany(s.companyInfo || {});
        setStockConfig(s.stockConfig || { skuMode: 'piece', bulkSize: 12, skuPrefix: 'RG', skuPadLength: 4 });
      }
    } catch (err) {
      showSnackbar('Error loading data: ' + err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showSnackbar]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── compute preview when challan selected ─────────────────────────────────
  useEffect(() => {
    if (!selectedChallan) { setPreview(null); return; }
    const items    = selectedChallan.items || [];
    const totalRet = selectedChallan.returnedQuantity || 0;
    const mode     = stockConfig.skuMode;
    const bulk     = stockConfig.bulkSize || 12;

    let totalLabels   = 0;
    const breakdown   = [];

    items.forEach((item, i) => {
      let qty = item.returnedQty || 0;
      if (!qty) {
        if (items.length === 1) qty = totalRet;
        else {
          const totalSent = items.reduce((s, it) => s + (it.quantity || 0), 0);
          qty = totalSent ? Math.round(totalRet * (item.quantity / totalSent)) : 0;
        }
      }
      if (!qty) return;

      let bulkLabels = 0, pieceLabels = 0;
      if (mode === 'bulk' && bulk > 1 && qty >= bulk) {
        bulkLabels  = Math.floor(qty / bulk);
        pieceLabels = qty % bulk;
      } else {
        pieceLabels = qty;
      }
      const itemLabels = bulkLabels + pieceLabels;
      totalLabels += itemLabels;
      breakdown.push({ name: item.productName || `Item ${i + 1}`, qty, bulkLabels, pieceLabels, itemLabels });
    });

    setPreview({ totalLabels, breakdown, mode, bulk });
  }, [selectedChallan, stockConfig]);

  // ── create stock ──────────────────────────────────────────────────────────
  const handleCreateStock = async () => {
    if (!selectedChallan) return;
    setCreating(true);
    try {
      const items    = selectedChallan.items || [];
      const totalRet = selectedChallan.returnedQuantity || 0;

      const payload = {
        challanId:    selectedChallan.id || selectedChallan._id,
        challanNumber:selectedChallan.challanNumber,
        vendorId:     selectedChallan.vendorId || null,
        vendorName:   selectedChallan.vendorName || '',
        items: items.map(item => {
          let qty = item.returnedQty || 0;
          if (!qty) {
            if (items.length === 1) qty = totalRet;
            else {
              const totalSent = items.reduce((s, it) => s + (it.quantity || 0), 0);
              qty = totalSent ? Math.round(totalRet * (item.quantity / totalSent)) : 0;
            }
          }
          return {
            productId:    item.productId || null,
            productName:  item.productName,
            packagingType:item.packagingType || 'piece',
            category:     item.category || '',
            sentQty:      item.quantity || 0,
            returnedQty:  qty
          };
        })
      };

      const res = await api.post('/stock', payload);
      if (res.data.success) {
        showSnackbar(`Stock created! ${res.data.data.totalLabels} labels generated.`, 'success');
        // Auto-print barcodes
        printStockRecordBarcodes(res.data.data, company);
        setSelectedChallan(null);
        setPreview(null);
        fetchAll();
        setTab(1); // switch to records tab
      }
    } catch (err) {
      showSnackbar('Failed to create stock: ' + (err.response?.data?.error || err.message), 'error');
    } finally {
      setCreating(false);
    }
  };

  // ── reprint ───────────────────────────────────────────────────────────────
  const handleReprint = (stock) => {
    printStockRecordBarcodes(stock, company);
  };

  // ── delete ────────────────────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this stock record?')) return;
    try {
      await api.delete(`/stock/${id}`);
      showSnackbar('Stock record deleted', 'info');
      fetchAll();
    } catch (err) {
      showSnackbar('Delete failed: ' + err.message, 'error');
    }
  };

  // ── export CSV ────────────────────────────────────────────────────────────
  const handleExportCSV = () => {
    const rows = [['Challan No.', 'Vendor', 'Date', 'Items', 'Total Qty', 'Total Labels', 'Mode', 'Status']];
    stocks.forEach(s => {
      rows.push([
        s.challanNumber, s.vendorName, fmtDate(s.createdAt),
        (s.items || []).length, s.totalReturnedQty, s.totalLabels,
        s.skuMode, s.status
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a'); a.href = url; a.download = 'stock_records.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  // ── filtered stocks ───────────────────────────────────────────────────────
  const filteredStocks = stocks.filter(s =>
    !search ||
    s.challanNumber?.toLowerCase().includes(search.toLowerCase()) ||
    s.vendorName?.toLowerCase().includes(search.toLowerCase())
  );

  // ─────────────────────────────────────────────────────────────────────────
  if (loading) return (
    <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
      <CircularProgress />
    </Box>
  );

  return (
    <Box sx={{ p: 2 }}>
      {/* ── Header ── */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Inventory2Icon sx={{ color: '#007185', fontSize: 28 }} />
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.1 }}>Stock Management</Typography>
          <Typography variant="body2" sx={{ color: '#565959' }}>
            Create stock from returned challans · Generate barcode labels · Track inventory
          </Typography>
        </Box>
        <Box sx={{ ml: 'auto' }}>
          <Tooltip title="Refresh"><IconButton onClick={fetchAll}><RefreshIcon /></IconButton></Tooltip>
        </Box>
      </Box>

      {/* ── Summary Cards ── */}
      {report && (
        <Grid container spacing={1.5} sx={{ mb: 2 }}>
          {[
            { label: 'Stock Records', value: report.summary?.totalRecords ?? 0, color: '#007185' },
            { label: 'Total Qty In Stock', value: report.summary?.totalReturnedQty ?? 0, color: '#007600' },
            { label: 'Total Labels Generated', value: report.summary?.totalLabels ?? 0, color: '#f57c00' },
            { label: 'Returned Challans Available', value: challans.length, color: '#1565c0' }
          ].map(card => (
            <Grid item xs={6} sm={3} key={card.label}>
              <Card sx={{ p: 1.5, textAlign: 'center', borderTop: `3px solid ${card.color}` }}>
                <Typography variant="h4" sx={{ fontWeight: 800, color: card.color }}>{card.value}</Typography>
                <Typography variant="caption" sx={{ color: '#565959' }}>{card.label}</Typography>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* ── Tabs ── */}
      <Card>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}
          sx={{ borderBottom: '2px solid #e7e7e7', px: 2, '& .MuiTab-root': { fontWeight: 700, minHeight: 42, fontSize: '0.8rem' } }}>
          <Tab icon={<AddBoxIcon fontSize="small" />} iconPosition="start" label="Create Stock" />
          <Tab icon={<Inventory2Icon fontSize="small" />} iconPosition="start" label={`Stock Records (${stocks.length})`} />
          <Tab icon={<BarChartIcon fontSize="small" />} iconPosition="start" label="Report" />
        </Tabs>

        {/* ── TAB 0: Create Stock ── */}
        <TabPanel value={tab} index={0}>
          <Box sx={{ p: 2 }}>
            <Alert severity="info" sx={{ mb: 2, fontSize: '0.8rem' }}>
              Select a returned challan below. Stock records and barcode labels will be created automatically based on your
              <strong> SKU Configuration</strong> in Settings (current mode: <strong>{stockConfig.skuMode?.toUpperCase()}</strong>
              {stockConfig.skuMode === 'bulk' ? `, bulk size: ${stockConfig.bulkSize} pcs` : ''}).
            </Alert>

            <Grid container spacing={2}>
              <Grid item xs={12} md={5}>
                <Autocomplete
                  options={challans}
                  getOptionLabel={c => `${c.challanNumber} — ${c.vendorName || 'Unknown'} (${c.returnStatus?.replace(/_/g,' ')})`}
                  value={selectedChallan}
                  onChange={(_, v) => setSelectedChallan(v)}
                  renderInput={params => (
                    <TextField {...params} label="Select Returned Challan" size="small" fullWidth
                      placeholder="Search challan number or vendor..." />
                  )}
                  renderOption={(props, option) => (
                    <Box component="li" {...props} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start !important', py: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>{option.challanNumber}</Typography>
                      <Typography variant="caption" sx={{ color: '#565959' }}>
                        {option.vendorName} · Returned: {option.returnedQuantity || 0} pcs · {option.returnStatus?.replace(/_/g,' ')}
                      </Typography>
                    </Box>
                  )}
                />
              </Grid>

              {selectedChallan && (
                <Grid item xs={12} md={7}>
                  <Paper sx={{ p: 2, border: '1px solid #d5d9d9', background: '#fafafa' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>Challan Details</Typography>
                    <Grid container spacing={1} sx={{ mb: 1.5 }}>
                      {[
                        ['Challan No.', selectedChallan.challanNumber],
                        ['Vendor', selectedChallan.vendorName || '—'],
                        ['Status', selectedChallan.returnStatus?.replace(/_/g, ' ')],
                        ['Total Returned', `${selectedChallan.returnedQuantity || 0} pcs`]
                      ].map(([l, v]) => (
                        <Grid item xs={6} key={l}>
                          <Typography variant="caption" sx={{ color: '#565959' }}>{l}</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>{v}</Typography>
                        </Grid>
                      ))}
                    </Grid>

                    <Divider sx={{ mb: 1.5 }} />
                    <Typography variant="body2" sx={{ fontWeight: 800, mb: 1 }}>Items</Typography>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Product</TableCell>
                            <TableCell align="right">Sent Qty</TableCell>
                            <TableCell align="right">Return Qty</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {(selectedChallan.items || []).map((item, i) => {
                            const bd = preview?.breakdown?.[i];
                            return (
                              <TableRow key={i}>
                                <TableCell>{item.productName}</TableCell>
                                <TableCell align="right">{item.quantity}</TableCell>
                                <TableCell align="right">{bd?.qty ?? item.returnedQty ?? '—'}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Paper>
                </Grid>
              )}
            </Grid>

            {/* ── Preview Box ── */}
            {preview && (
              <Paper sx={{ mt: 2, p: 2, border: '2px dashed #007185', background: '#f2f9fa' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#007185', mb: 1 }}>
                  📋 Label Preview — {preview.totalLabels} labels will be printed
                </Typography>
                <Grid container spacing={1}>
                  {preview.breakdown.map((bd, i) => (
                    <Grid item xs={12} sm={6} md={4} key={i}>
                      <Box sx={{ p: 1.5, background: '#fff', border: '1px solid #d5d9d9', borderRadius: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 800, mb: 0.5, fontSize: '0.8rem' }}>{bd.name}</Typography>
                        <Typography variant="caption" sx={{ color: '#565959', display: 'block' }}>
                          Returned qty: <strong>{bd.qty} pcs</strong>
                        </Typography>
                        {preview.mode === 'bulk' ? (
                          <>
                            {bd.bulkLabels > 0 && (
                              <Chip size="small" label={`${bd.bulkLabels} Bulk labels (${preview.bulk} pcs each)`}
                                sx={{ mt: 0.5, mr: 0.5, background: '#007185', color: '#fff', fontSize: '0.7rem' }} />
                            )}
                            {bd.pieceLabels > 0 && (
                              <Chip size="small" label={`${bd.pieceLabels} Piece labels`}
                                sx={{ mt: 0.5, background: '#f0c14b', color: '#111', fontSize: '0.7rem' }} />
                            )}
                          </>
                        ) : (
                          <Chip size="small" label={`${bd.pieceLabels} Piece labels`}
                            sx={{ mt: 0.5, background: '#007185', color: '#fff', fontSize: '0.7rem' }} />
                        )}
                      </Box>
                    </Grid>
                  ))}
                </Grid>
                <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                  <Button
                    variant="contained" color="primary" startIcon={<QrCode2Icon />}
                    onClick={handleCreateStock} disabled={creating}
                    sx={{ fontWeight: 800, px: 3 }}
                  >
                    {creating ? 'Creating...' : `Create Stock & Print ${preview.totalLabels} Labels`}
                  </Button>
                  <Button variant="outlined" onClick={() => { setSelectedChallan(null); setPreview(null); }}>
                    Cancel
                  </Button>
                </Box>
              </Paper>
            )}

            {!selectedChallan && (
              <Box sx={{ textAlign: 'center', py: 6, color: '#565959' }}>
                <Inventory2Icon sx={{ fontSize: 56, opacity: 0.2, mb: 1 }} />
                <Typography variant="body2">Select a returned challan above to create stock entries and barcode labels</Typography>
              </Box>
            )}
          </Box>
        </TabPanel>

        {/* ── TAB 1: Stock Records ── */}
        <TabPanel value={tab} index={1}>
          <Box sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
              <TextField
                size="small" placeholder="Search challan or vendor..."
                value={search} onChange={e => setSearch(e.target.value)}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18 }} /></InputAdornment> }}
                sx={{ flex: 1, maxWidth: 320 }}
              />
              <Button variant="outlined" size="small" startIcon={<DownloadIcon />} onClick={handleExportCSV}>
                Export CSV
              </Button>
            </Box>

            {filteredStocks.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 5, color: '#565959' }}>
                <Typography variant="body2">No stock records found. Create stock from the "Create Stock" tab.</Typography>
              </Box>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>#</TableCell>
                      <TableCell>Challan No.</TableCell>
                      <TableCell>Vendor</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell align="right">Items</TableCell>
                      <TableCell align="right">Total Qty</TableCell>
                      <TableCell align="right">Labels</TableCell>
                      <TableCell>Mode</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredStocks.map((s, idx) => (
                      <TableRow key={s.id} hover>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: '#007185' }}>{s.challanNumber}</TableCell>
                        <TableCell>{s.vendorName || '—'}</TableCell>
                        <TableCell>{fmtDate(s.createdAt)}</TableCell>
                        <TableCell align="right">{(s.items || []).length}</TableCell>
                        <TableCell align="right">{s.totalReturnedQty}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{s.totalLabels}</TableCell>
                        <TableCell>
                          <Chip size="small" label={s.skuMode === 'bulk' ? `Bulk (${s.bulkSize})` : 'Piece'}
                            sx={{ fontSize: '0.7rem', background: s.skuMode === 'bulk' ? '#e3f2fd' : '#e8f5e9', color: '#0f1111' }} />
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={s.status} color={STATUS_COLOR[s.status] || 'default'} sx={{ fontSize: '0.7rem' }} />
                        </TableCell>
                        <TableCell>
                          <Stack direction="row" spacing={0.5}>
                            <Tooltip title="Reprint Barcode Labels">
                              <IconButton size="small" onClick={() => handleReprint(s)} sx={{ color: '#007185' }}>
                                <QrCode2Icon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Record">
                              <IconButton size="small" onClick={() => handleDelete(s.id)} sx={{ color: '#c40000' }}>
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
        </TabPanel>

        {/* ── TAB 2: Report ── */}
        <TabPanel value={tab} index={2}>
          <Box sx={{ p: 2 }}>
            {!report ? (
              <Typography>Loading report...</Typography>
            ) : (
              <Grid container spacing={2}>
                {/* By Vendor */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>By Vendor</Typography>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Vendor</TableCell>
                          <TableCell align="right">Records</TableCell>
                          <TableCell align="right">Total Qty</TableCell>
                          <TableCell align="right">Labels</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(report.byVendor || []).length === 0 ? (
                          <TableRow><TableCell colSpan={4} align="center">No data</TableCell></TableRow>
                        ) : (report.byVendor || []).map((row, i) => (
                          <TableRow key={i} hover>
                            <TableCell sx={{ fontWeight: 600 }}>{row.vendorName}</TableCell>
                            <TableCell align="right">{row.records}</TableCell>
                            <TableCell align="right">{row.qty}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, color: '#007185' }}>{row.labels}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>

                {/* By Product */}
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" sx={{ fontWeight: 800, mb: 1 }}>By Product</Typography>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Product</TableCell>
                          <TableCell align="right">Total Qty</TableCell>
                          <TableCell align="right">Labels</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(report.byProduct || []).length === 0 ? (
                          <TableRow><TableCell colSpan={3} align="center">No data</TableCell></TableRow>
                        ) : (report.byProduct || []).map((row, i) => (
                          <TableRow key={i} hover>
                            <TableCell sx={{ fontWeight: 600 }}>{row.productName}</TableCell>
                            <TableCell align="right">{row.qty}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, color: '#007185' }}>{row.labels}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>

                {/* Export */}
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                    <Button variant="outlined" size="small" startIcon={<DownloadIcon />} onClick={handleExportCSV}>
                      Export Stock Report CSV
                    </Button>
                    <Button variant="outlined" size="small" startIcon={<PrintIcon />}
                      onClick={() => {
                        const w = window.open('', '_blank', 'width=800,height=700');
                        if (!w) return;
                        const rows = (report.byVendor || []).map(r =>
                          `<tr><td>${r.vendorName}</td><td>${r.records}</td><td>${r.qty}</td><td>${r.labels}</td></tr>`
                        ).join('');
                        w.document.write(`<!DOCTYPE html><html><head><title>Stock Report</title>
                        <style>body{font-family:Arial;font-size:12px;padding:20px}
                        table{border-collapse:collapse;width:100%}
                        th,td{border:1px solid #ccc;padding:6px 10px;text-align:left}
                        th{background:#f3f3f3;font-weight:700}h1{font-size:18px;margin-bottom:16px}</style></head>
                        <body><h1>Stock Report — ${company.name || 'Renic Garments'}</h1>
                        <p>Total Records: <b>${report.summary.totalRecords}</b> &nbsp;|&nbsp; Total Qty: <b>${report.summary.totalReturnedQty}</b> &nbsp;|&nbsp; Total Labels: <b>${report.summary.totalLabels}</b></p>
                        <table><thead><tr><th>Vendor</th><th>Records</th><th>Qty</th><th>Labels</th></tr></thead>
                        <tbody>${rows}</tbody></table></body></html>`);
                        w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
                      }}>
                      Print Report
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            )}
          </Box>
        </TabPanel>
      </Card>
    </Box>
  );
}
