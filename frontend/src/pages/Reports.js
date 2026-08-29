import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, CircularProgress, Chip,
  Grid, Paper, TextField, Collapse, IconButton, Tooltip
} from '@mui/material';
import DownloadIcon      from '@mui/icons-material/Download';
import FileDownloadIcon  from '@mui/icons-material/FileDownload';
import PictureAsPdfIcon  from '@mui/icons-material/PictureAsPdf';
import PrintIcon         from '@mui/icons-material/Print';
import ExpandMoreIcon    from '@mui/icons-material/ExpandMore';
import ExpandLessIcon    from '@mui/icons-material/ExpandLess';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';
import { buildChallansPDFHTML, exportPDFDocument } from '../utils/pdfHelper';

const fmtDate = (d) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('en-IN'); }
  catch { return String(d); }
};

const cur = (n) =>
  '₹' + parseFloat(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

function StatusChip({ value }) {
  const map = {
    active:             { bg: '#f2f9fa', color: '#007185' },
    closed:             { bg: '#f2f8f2', color: '#007600' },
    fully_returned:     { bg: '#f2f8f2', color: '#007600' },
    partially_returned: { bg: '#fff4e5', color: '#b12704' },
    not_returned:       { bg: '#fdf0f0', color: '#c40000' },
  };
  const s  = value || '';
  const sc = map[s] || { bg: '#eaedd9', color: '#565959' };
  return (
    <Chip
      label={s.replace(/_/g, ' ') || '—'}
      size="small"
      sx={{ backgroundColor: sc.bg, color: sc.color, fontWeight: 700, fontSize: '0.7rem', textTransform: 'capitalize' }}
    />
  );
}

function SummaryStrip({ items }) {
  return (
    <Grid container spacing={1.5} sx={{ mb: 2 }}>
      {items.map(({ label, value, color }) => (
        <Grid item xs={6} sm={4} md={2.4} key={label}>
          <Card sx={{ p: 1.2, borderLeft: `4px solid ${color || '#007185'}` }}>
            <Typography variant="caption" sx={{ color: '#565959', display: 'block', textTransform: 'uppercase', fontWeight: 700, fontSize: '0.68rem' }}>
              {label}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: color || '#0f1111', mt: 0.2 }}>
              {value}
            </Typography>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}

function ChallanTable({ challans, categories, onExportSingleCSV, onExportSinglePDF }) {
  if (!challans || challans.length === 0)
    return (
      <Typography sx={{ color: '#565959', textAlign: 'center', py: 2 }}>
        No challans in this period.
      </Typography>
    );

  return (
    <TableContainer component={Paper} sx={{ border: '1px solid #d5d9d9', borderRadius: '4px' }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Challan #</TableCell>
            <TableCell>Vendor</TableCell>
            <TableCell>Created Date</TableCell>
            <TableCell>Return Date</TableCell>
            <TableCell align="right">Total Qty</TableCell>
            <TableCell align="right">Total Amount</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="center">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {challans.map((c, i) => (
            <TableRow key={c.id || c._id || i} hover>
              <TableCell sx={{ fontWeight: 800, color: '#007185' }}>{c.challanNumber}</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>{c.vendorName}</TableCell>
              <TableCell>{fmtDate(c.createdAt)}</TableCell>
              <TableCell>{fmtDate(c.returnDate)}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 700 }}>{c.totalQuantity}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 800, color: '#007185' }}>{cur(c.totalAmount)}</TableCell>
              <TableCell><StatusChip value={c.status} /></TableCell>
              <TableCell align="center">
                <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.2 }}>
                  <Tooltip title="Export Particular Challan PDF">
                    <IconButton size="small" onClick={() => onExportSinglePDF(c)} sx={{ color: '#c40000' }}>
                      <PictureAsPdfIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Export Particular Challan CSV">
                    <IconButton size="small" onClick={() => onExportSingleCSV(c)} sx={{ color: '#007600' }}>
                      <DownloadIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Print / PDF">
                    <IconButton size="small" onClick={() => window.open(`/challan/${c.id || c._id}/print`, '_blank')} sx={{ color: '#232f3e' }}>
                      <PrintIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function VendorReport({ data, categories, onExportSingleCSV, onExportSinglePDF }) {
  const [expanded, setExpanded] = useState({});
  const safeData = Array.isArray(data) ? data : [];
  const toggle = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const totals = safeData.reduce(
    (acc, v) => ({
      challans: acc.challans + (v.totalChallans || 0),
      amount:   acc.amount   + (v.totalAmount   || 0),
      qty:      acc.qty      + (v.totalQuantity || 0),
      remain:   acc.remain   + (v.remaining     || 0),
    }),
    { challans: 0, amount: 0, qty: 0, remain: 0 }
  );

  return (
    <Box>
      <SummaryStrip items={[
        { label: 'Total Vendors',     value: safeData.length,    color: '#007185' },
        { label: 'Total Challans',    value: totals.challans,    color: '#131921' },
        { label: 'Total Amount',      value: cur(totals.amount), color: '#007600' },
        { label: 'Total Qty Sent',    value: totals.qty,         color: '#b12704' },
        { label: 'Qty Still Pending', value: totals.remain,      color: '#c40000' },
      ]} />

      {safeData.length === 0 ? (
        <Box sx={{ p: 3, textAlign: 'center', border: '1px solid #d5d9d9', borderRadius: '4px' }}>
          <Typography sx={{ color: '#565959' }}>No vendor data available.</Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {safeData.map((vendor, vi) => {
            const vendorKey = vendor.vendorId || vendor.vendorName || String(vi);
            const isOpen    = !!expanded[vendorKey];
            const challanList = Array.isArray(vendor.challans) ? vendor.challans : [];

            return (
              <Card key={vendorKey} sx={{ border: '1px solid #d5d9d9', overflow: 'hidden' }}>
                <Box
                  onClick={() => toggle(vendorKey)}
                  sx={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    flexWrap: 'wrap', gap: 1, p: 1.5, cursor: 'pointer',
                    backgroundColor: '#f7f7f7',
                    '&:hover': { backgroundColor: '#f0f3f6' },
                  }}
                >
                  <Box sx={{ minWidth: 160 }}>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#007185' }}>
                      {vendor.vendorName || '—'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#565959' }}>
                      {[vendor.mobile, vendor.gstNumber ? 'GST: ' + vendor.gstNumber : '', vendor.address]
                        .filter(Boolean).join(' · ') || 'No contact info'}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Chip
                      label={`${vendor.totalChallans || 0} Challans`}
                      size="small"
                      sx={{ backgroundColor: '#f2f9fa', color: '#007185', fontWeight: 700, fontSize: '0.7rem' }}
                    />
                    <Chip
                      label={cur(vendor.totalAmount)}
                      size="small"
                      sx={{ backgroundColor: '#f2f8f2', color: '#007600', fontWeight: 700, fontSize: '0.7rem' }}
                    />
                    <Chip
                      label={`Qty: ${vendor.totalQuantity || 0}`}
                      size="small"
                      sx={{ backgroundColor: '#fff4e5', color: '#b12704', fontWeight: 700, fontSize: '0.7rem' }}
                    />
                    <IconButton size="small" sx={{ color: '#007185' }}>
                      {isOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                    </IconButton>
                  </Box>
                </Box>

                <Collapse in={isOpen}>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          {['Challan #','Created Date','Return Date','Total Qty','Returned','Remaining','Amount','Status','Actions'].map(h => (
                            <TableCell key={h} sx={{ fontWeight: 700 }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {challanList.map((c, ci) => (
                          <TableRow key={c.id || ci} hover>
                            <TableCell sx={{ fontWeight: 800, color: '#007185' }}>{c.challanNumber}</TableCell>
                            <TableCell>{fmtDate(c.createdAt)}</TableCell>
                            <TableCell>{fmtDate(c.returnDate)}</TableCell>
                            <TableCell align="right">{c.totalQuantity}</TableCell>
                            <TableCell align="right" sx={{ color: '#007600', fontWeight: 700 }}>{c.returnedQuantity || 0}</TableCell>
                            <TableCell align="right" sx={{ color: '#c40000', fontWeight: 800 }}>{c.remaining || 0}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 800, color: '#007185' }}>{cur(c.totalAmount)}</TableCell>
                            <TableCell><StatusChip value={c.status} /></TableCell>
                            <TableCell align="center">
                              <Box sx={{ display: 'flex', gap: 0.2, justifyContent: 'center' }}>
                                <IconButton size="small" onClick={() => onExportSinglePDF(c)} sx={{ color: '#c40000' }}>
                                  <PictureAsPdfIcon fontSize="small" />
                                </IconButton>
                                <IconButton size="small" onClick={() => onExportSingleCSV(c)} sx={{ color: '#007600' }}>
                                  <DownloadIcon fontSize="small" />
                                </IconButton>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Collapse>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

const REPORT_TYPES = [
  { key: 'daily',   label: 'Daily',       color: '#007185' },
  { key: 'weekly',  label: 'Weekly',      color: '#232f3e' },
  { key: 'monthly', label: 'Monthly',     color: '#007600' },
  { key: 'vendor',  label: 'Vendor-Wise', color: '#b12704' },
  { key: 'pending', label: 'Pending',     color: '#c40000' },
];

function Reports() {
  const [activeReport, setActiveReport] = useState('daily');
  const [loading,      setLoading]      = useState(false);
  const [reportData,   setReportData]   = useState(null);
  const [categories,   setCategories]   = useState([]);
  const [error,        setError]        = useState('');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  const [company, setCompany] = useState({});

  useEffect(() => {
    api.get('/packaging-categories')
      .then(res => { if (res.data.success) setCategories(res.data.categories || []); })
      .catch(console.error);
    api.get('/settings')
      .then(res => { if (res.data.success && res.data.settings?.companyInfo) setCompany(res.data.settings.companyInfo); })
      .catch(console.error);
  }, []);

  const loadReport = useCallback(async (type) => {
    setLoading(true);
    setError('');
    setReportData(null);
    try {
      let res;
      switch (type) {
        case 'daily':   res = await api.get(`/reports/daily?date=${selectedDate}`); break;
        case 'weekly':  res = await api.get('/reports/weekly');  break;
        case 'monthly': res = await api.get('/reports/monthly'); break;
        case 'vendor':  res = await api.get('/reports/vendor-wise'); break;
        case 'pending': res = await api.get('/challans/overdue/list'); break;
        default: break;
      }
      setReportData(res ? res.data : null);
    } catch (err) {
      setError(
        (err.response && err.response.data && err.response.data.error)
          ? err.response.data.error
          : 'Failed to load report. Please check the server is running.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => { loadReport(activeReport); }, [activeReport, loadReport]);

  const handleExportCSV = (singleChallan = null) => {
    if (!reportData && !singleChallan) return;
    let rows = [];
    const filename = singleChallan
      ? `challan-${singleChallan.challanNumber}.csv`
      : `${activeReport}-report-${selectedDate}.csv`;

    rows.push(['Challan #','Vendor Name','Vendor Mobile','GST Number','Created Date','Item Name','Category','Quantity','Packaging Type','Rate','Amount','Status']);

    const targetList = singleChallan ? [singleChallan] : (
      activeReport === 'pending'
        ? (reportData.overdueChallans || [])
        : ((reportData.report && Array.isArray(reportData.report.challans)) ? reportData.report.challans : [])
    );

    targetList.forEach(c => {
      if (c.items && c.items.length > 0) {
        c.items.forEach(i => {
          const catName = getCategoryDisplayName(i.category, categories);
          const pkgName = getCategoryDisplayName(i.packagingType, categories) || i.packagingType || 'Piece';
          rows.push([
            c.challanNumber, c.vendorName || '', c.vendorMobile || '', c.gstNumber || 'N/A',
            fmtDate(c.createdAt),
            i.productName || '—', catName || '—',
            i.quantity || 0, pkgName,
            (i.rate || 0).toFixed(2), (i.amount || (i.quantity * i.rate) || 0).toFixed(2), c.status || 'active'
          ]);
        });
      } else {
        rows.push([
          c.challanNumber, c.vendorName || '', c.vendorMobile || '', c.gstNumber || 'N/A',
          fmtDate(c.createdAt),
          '—', '—', c.totalQuantity || 0, 'Piece', '—', (c.totalAmount || 0).toFixed(2), c.status || 'active'
        ]);
      }
    });

    const csv  = rows.map(r => r.map(v => `"${v != null ? String(v).replace(/"/g, '""') : ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = (singleChallan = null) => {
    if (!reportData && !singleChallan) return;
    const targetList = singleChallan ? [singleChallan] : (
      activeReport === 'pending'
        ? (reportData.overdueChallans || [])
        : ((reportData.report && Array.isArray(reportData.report.challans)) ? reportData.report.challans : [])
    );

    if (!targetList || targetList.length === 0) return;
    const htmlContent = buildChallansPDFHTML(targetList, company, categories);
    exportPDFDocument(htmlContent);
  };

  const activeInfo = REPORT_TYPES.find(r => r.key === activeReport) || REPORT_TYPES[0];

  return (
    <Box sx={{ pb: 2 }}>
      <Box sx={{ mb: 1.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f1111' }}>Renic Garments Reports & Analytics</Typography>
        <Typography variant="caption" sx={{ color: '#565959' }}>
          Dense ledger analytics, period summaries & instant PDF/CSV exports
        </Typography>
      </Box>

      {/* Report selector tabs */}
      <Grid container spacing={1} sx={{ mb: 1.5 }}>
        {REPORT_TYPES.map(rt => (
          <Grid item xs={6} sm={4} md={2.4} key={rt.key}>
            <Card
              onClick={() => setActiveReport(rt.key)}
              sx={{
                p: 1, textAlign: 'center', cursor: 'pointer',
                border: activeReport === rt.key ? `2px solid ${rt.color}` : '1px solid #d5d9d9',
                backgroundColor: activeReport === rt.key ? '#fff8e7' : '#fff',
                transition: 'all 0.15s',
              }}
            >
              <Typography variant="body2" sx={{
                fontWeight: activeReport === rt.key ? 800 : 600,
                color: activeReport === rt.key ? '#111111' : '#565959',
                fontSize: '0.8rem'
              }}>
                {rt.label}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Report card container */}
      <Card sx={{ border: '1px solid #d5d9d9' }}>
        <Box sx={{
          p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 1, borderBottom: '1px solid #d5d9d9',
          backgroundColor: '#f7f7f7',
        }}>
          <Typography variant="h6" sx={{ fontWeight: 800, color: activeInfo.color }}>
            {activeInfo.label} Report
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            {activeReport === 'daily' && (
              <TextField
                type="date" size="small" value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ '& .MuiOutlinedInput-root': { height: '32px', backgroundColor: '#fff' }, width: 140 }}
              />
            )}
            <Button
              variant="contained"
              sx={{ backgroundColor: '#c40000', color: '#fff', '&:hover': { backgroundColor: '#a00000' } }}
              startIcon={<PictureAsPdfIcon />}
              onClick={() => handleExportPDF()}
              disabled={!reportData}
              size="small"
            >
              Export PDF
            </Button>
            <Button
              variant="contained"
              color="secondary"
              startIcon={<FileDownloadIcon />}
              onClick={() => handleExportCSV()}
              disabled={!reportData}
              size="small"
            >
              Export CSV
            </Button>
          </Box>
        </Box>

        <Box sx={{ p: 2 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={30} /></Box>
          ) : error ? (
            <Typography sx={{ color: '#c40000', fontWeight: 600 }}>{error}</Typography>
          ) : !reportData ? (
            <Typography sx={{ color: '#565959' }}>No data available.</Typography>
          ) : ['daily', 'weekly', 'monthly'].includes(activeReport) ? (
            <>
              <SummaryStrip items={[
                { label: 'Total Challans', value: reportData.report?.totalChallans || 0, color: '#007185' },
                { label: 'Total Valuation', value: cur(reportData.report?.totalAmount), color: '#007600' },
                { label: 'Report Period', value: reportData.report?.date || reportData.report?.period || 'Current', color: '#131921' },
              ]} />
              <ChallanTable challans={reportData.report?.challans} categories={categories} onExportSingleCSV={handleExportCSV} onExportSinglePDF={handleExportPDF} />
            </>
          ) : activeReport === 'vendor' ? (
            <VendorReport data={Array.isArray(reportData.report) ? reportData.report : []} categories={categories} onExportSingleCSV={handleExportCSV} onExportSinglePDF={handleExportPDF} />
          ) : (
            <ChallanTable challans={reportData.overdueChallans} categories={categories} onExportSingleCSV={handleExportCSV} onExportSinglePDF={handleExportPDF} />
          )}
        </Box>
      </Card>
    </Box>
  );
}

export default Reports;
