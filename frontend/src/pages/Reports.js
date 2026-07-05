import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Card, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, CircularProgress, Grid, Paper, Chip,
  Button, Divider, TextField, Collapse, IconButton,
} from '@mui/material';
import DownloadIcon      from '@mui/icons-material/Download';
import PrintIcon         from '@mui/icons-material/Print';
import ExpandMoreIcon    from '@mui/icons-material/ExpandMore';
import ExpandLessIcon    from '@mui/icons-material/ExpandLess';
import api from '../utils/api';

// ── pure helpers (no JSX) ─────────────────────────────────────────────────────
const fmtDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? '—'
    : dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const cur = (n) =>
  '₹' + parseFloat(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });

// ── status chip ───────────────────────────────────────────────────────────────
function StatusChip({ value }) {
  const map = {
    active:             { bg: '#e3f2fd', color: '#1565c0' },
    closed:             { bg: '#c8e6c9', color: '#2e7d32' },
    fully_returned:     { bg: '#c8e6c9', color: '#2e7d32' },
    partially_returned: { bg: '#fff9c4', color: '#f57f17' },
    not_returned:       { bg: '#ffcdd2', color: '#c62828' },
  };
  const s  = value || '';
  const sc = map[s] || { bg: '#e0e0e0', color: '#555' };
  return (
    <Chip
      label={s.replace(/_/g, ' ') || '—'}
      size="small"
      sx={{ backgroundColor: sc.bg, color: sc.color, fontWeight: 600, textTransform: 'capitalize' }}
    />
  );
}

// ── summary strip ─────────────────────────────────────────────────────────────
function SummaryStrip({ items }) {
  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3 }}>
      {items.map(({ label, value, color }) => (
        <Card key={label} sx={{ flex: '1 1 130px', p: 2, textAlign: 'center', border: '1px solid #e0e0e0' }}>
          <Typography variant="caption" sx={{ color: '#888', display: 'block' }}>{label}</Typography>
          <Typography variant="h5" sx={{ fontWeight: 700, color: color || '#1a1a1a' }}>{value}</Typography>
        </Card>
      ))}
    </Box>
  );
}

// ── shared challan table ──────────────────────────────────────────────────────
function ChallanTable({ challans }) {
  if (!challans || challans.length === 0)
    return (
      <Typography sx={{ color: '#999', textAlign: 'center', py: 3 }}>
        No challans in this period.
      </Typography>
    );
  return (
    <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ backgroundColor: '#1565c0' }}>
            {['Challan #','Vendor','Created Date','Return Date','Total Qty','Total Amount','Status'].map(h => (
              <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}
                align={['Total Qty','Total Amount'].includes(h) ? 'right' : 'left'}>{h}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {challans.map((c, i) => (
            <TableRow key={c.id || i} sx={{ backgroundColor: i % 2 === 0 ? '#fff' : '#fafafa' }}>
              <TableCell sx={{ fontWeight: 600, color: '#1565c0' }}>{c.challanNumber}</TableCell>
              <TableCell>{c.vendorName}</TableCell>
              <TableCell>{fmtDate(c.createdAt)}</TableCell>
              <TableCell>{fmtDate(c.returnDate)}</TableCell>
              <TableCell align="right">{c.totalQuantity}</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600 }}>{cur(c.totalAmount)}</TableCell>
              <TableCell><StatusChip value={c.status} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// ── vendor-wise expandable report ────────────────────────────────────────────
function VendorReport({ data }) {
  const [expanded, setExpanded] = useState({});

  // guard — data must be array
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
        { label: 'Total Vendors',     value: safeData.length,    color: '#1565c0' },
        { label: 'Total Challans',    value: totals.challans,    color: '#6a1b9a' },
        { label: 'Total Amount',      value: cur(totals.amount), color: '#2e7d32' },
        { label: 'Total Qty Sent',    value: totals.qty,         color: '#e65100' },
        { label: 'Qty Still Pending', value: totals.remain,      color: '#c62828' },
      ]} />

      {safeData.length === 0 ? (
        <Box sx={{ p: 4, textAlign: 'center', border: '1px solid #e0e0e0', borderRadius: '8px' }}>
          <Typography sx={{ color: '#999' }}>No vendor data available.</Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {safeData.map((vendor, vi) => {
            const vendorKey = vendor.vendorId || vendor.vendorName || String(vi);
            const isOpen    = !!expanded[vendorKey];
            const challanList = Array.isArray(vendor.challans) ? vendor.challans : [];

            return (
              <Card key={vendorKey} sx={{ border: '1px solid #e0e0e0', overflow: 'hidden' }}>
                {/* ── Vendor header ── */}
                <Box
                  onClick={() => toggle(vendorKey)}
                  sx={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    flexWrap: 'wrap', gap: 1.5, p: 2, cursor: 'pointer',
                    backgroundColor: '#f4f8fd',
                    '&:hover': { backgroundColor: '#e8f0fe' },
                  }}
                >
                  <Box sx={{ minWidth: 160 }}>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#1565c0' }}>
                      {vendor.vendorName || '—'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#666' }}>
                      {[vendor.mobile, vendor.gstNumber ? 'GST: ' + vendor.gstNumber : '', vendor.address]
                        .filter(Boolean).join(' · ') || 'No contact info'}
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    <Chip
                      label={`${vendor.totalChallans || 0} Challan${(vendor.totalChallans || 0) !== 1 ? 's' : ''}`}
                      size="small"
                      sx={{ backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 700 }}
                    />
                    <Chip
                      label={cur(vendor.totalAmount)}
                      size="small"
                      sx={{ backgroundColor: '#e8f5e9', color: '#2e7d32', fontWeight: 700 }}
                    />
                    <Chip
                      label={`Qty: ${vendor.totalQuantity || 0}`}
                      size="small"
                      sx={{ backgroundColor: '#fff3e0', color: '#e65100', fontWeight: 700 }}
                    />
                    <Chip
                      label={`Remaining: ${vendor.remaining || 0}`}
                      size="small"
                      sx={{
                        backgroundColor: (vendor.remaining || 0) === 0 ? '#c8e6c9' : '#ffcdd2',
                        color:           (vendor.remaining || 0) === 0 ? '#2e7d32' : '#c62828',
                        fontWeight: 700,
                      }}
                    />
                    {(vendor.overdue || 0) > 0 && (
                      <Chip label={`${vendor.overdue} Overdue`} size="small" color="error" />
                    )}
                  </Box>

                  <IconButton size="small" sx={{ color: '#1565c0' }}>
                    {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                  </IconButton>
                </Box>

                {/* ── Expanded challan table ── */}
                <Collapse in={isOpen}>
                  <Divider />
                  {challanList.length === 0 ? (
                    <Typography sx={{ color: '#999', textAlign: 'center', py: 2, fontSize: '0.85rem' }}>
                      No challans for this vendor.
                    </Typography>
                  ) : (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow sx={{ backgroundColor: '#1565c0' }}>
                            {[
                              'Challan #','Created Date','Return Date',
                              'Total Qty','Returned','Remaining','Amount',
                              'Status','Return Status',
                            ].map(h => (
                              <TableCell key={h}
                                sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap', py: 1 }}
                                align={['Total Qty','Returned','Remaining','Amount'].includes(h) ? 'right' : 'left'}>
                                {h}
                              </TableCell>
                            ))}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {challanList.map((c, ci) => {
                            const isOverdueRow =
                              c.returnStatus !== 'fully_returned' &&
                              c.returnDate &&
                              new Date(c.returnDate) < new Date();
                            return (
                              <TableRow
                                key={c.id || ci}
                                sx={{
                                  backgroundColor: ci % 2 === 0 ? '#fff' : '#fafafa',
                                  '&:hover': { backgroundColor: '#f0f7ff' },
                                }}
                              >
                                <TableCell sx={{ fontWeight: 600, color: '#1565c0' }}>
                                  {c.challanNumber}
                                </TableCell>
                                <TableCell>{fmtDate(c.createdAt)}</TableCell>
                                <TableCell sx={{ color: isOverdueRow ? '#c62828' : 'inherit', fontWeight: isOverdueRow ? 700 : 400 }}>
                                  {fmtDate(c.returnDate)}
                                </TableCell>
                                <TableCell align="right">{c.totalQuantity}</TableCell>
                                <TableCell align="right" sx={{ color: '#2e7d32', fontWeight: 600 }}>
                                  {c.returnedQuantity || 0}
                                </TableCell>
                                <TableCell align="right"
                                  sx={{ color: (c.remaining || 0) === 0 ? '#2e7d32' : '#c62828', fontWeight: 700 }}>
                                  {c.remaining || 0}
                                </TableCell>
                                <TableCell align="right" sx={{ fontWeight: 600 }}>
                                  {cur(c.totalAmount)}
                                </TableCell>
                                <TableCell><StatusChip value={c.status} /></TableCell>
                                <TableCell><StatusChip value={c.returnStatus} /></TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Collapse>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}

// ── report type definitions (plain objects, no JSX) ──────────────────────────
const REPORT_TYPES = [
  { key: 'daily',   label: 'Daily',           color: '#1565c0' },
  { key: 'weekly',  label: 'Weekly',          color: '#6a1b9a' },
  { key: 'monthly', label: 'Monthly',         color: '#00695c' },
  { key: 'vendor',  label: 'Vendor-wise',     color: '#e65100' },
  { key: 'pending', label: 'Pending Returns', color: '#c62828' },
];

// ═══════════════════════════════════════════════════════════════════════════════
function Reports() {
  const [activeReport, setActiveReport] = useState('daily');
  const [loading,      setLoading]      = useState(false);
  const [reportData,   setReportData]   = useState(null);
  const [error,        setError]        = useState('');
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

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

  const handleExportCSV = () => {
    if (!reportData) return;
    let rows = [];
    const filename = `${activeReport}-report-${selectedDate}.csv`;

    if (activeReport === 'vendor') {
      const data = Array.isArray(reportData.report) ? reportData.report : [];
      rows.push(['Vendor','Mobile','GST','Total Challans','Total Amount','Total Qty','Remaining','Overdue']);
      data.forEach(r => rows.push([
        r.vendorName, r.mobile || '', r.gstNumber || '',
        r.totalChallans, (r.totalAmount || 0).toFixed(2),
        r.totalQuantity || 0, r.remaining || 0, r.overdue || 0,
      ]));
    } else if (activeReport === 'pending') {
      const data = Array.isArray(reportData.overdueChallans) ? reportData.overdueChallans : [];
      rows.push(['Challan #','Vendor','Created','Return Date','Days Overdue','Total Qty','Returned','Remaining']);
      data.forEach(c => rows.push([
        c.challanNumber, c.vendorName, fmtDate(c.createdAt), fmtDate(c.returnDate),
        c.daysOverdue, c.totalQuantity, c.returnedQuantity || 0,
        (c.totalQuantity || 0) - (c.returnedQuantity || 0),
      ]));
    } else {
      const challans = (reportData.report && Array.isArray(reportData.report.challans))
        ? reportData.report.challans : [];
      rows.push(['Challan #','Vendor','Created Date','Return Date','Total Qty','Total Amount','Status']);
      challans.forEach(c => rows.push([
        c.challanNumber, c.vendorName, fmtDate(c.createdAt), fmtDate(c.returnDate),
        c.totalQuantity, (c.totalAmount || 0).toFixed(2), c.status,
      ]));
    }

    const csv  = rows.map(r => r.map(v => `"${v != null ? v : ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  // ── render content ────────────────────────────────────────────────────────
  const renderContent = () => {
    if (loading) return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );

    if (error) return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography sx={{ color: '#c62828', mb: 1, fontWeight: 600 }}>{error}</Typography>
        <Button variant="outlined" onClick={() => loadReport(activeReport)}
          sx={{ textTransform: 'none', mt: 1 }}>Retry</Button>
      </Box>
    );

    if (!reportData) return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography sx={{ color: '#999' }}>No data available.</Typography>
      </Box>
    );

    // daily / weekly / monthly
    if (['daily', 'weekly', 'monthly'].includes(activeReport)) {
      const r = (reportData.report && typeof reportData.report === 'object') ? reportData.report : {};
      return (
        <>
          <SummaryStrip items={[
            { label: 'Total Challans', value: r.totalChallans || 0, color: '#1565c0' },
            { label: 'Total Amount',   value: cur(r.totalAmount),   color: '#2e7d32' },
            { label: 'Period',         value: r.date || r.month || r.period || '—', color: '#555' },
          ]} />
          <ChallanTable challans={r.challans} />
        </>
      );
    }

    // vendor-wise
    if (activeReport === 'vendor') {
      return <VendorReport data={Array.isArray(reportData.report) ? reportData.report : []} />;
    }

    // pending returns
    if (activeReport === 'pending') {
      const data = Array.isArray(reportData.overdueChallans) ? reportData.overdueChallans : [];
      return (
        <>
          <SummaryStrip items={[
            { label: 'Overdue Challans',  value: data.length, color: '#c62828' },
            {
              label: 'Total Qty Pending',
              value: data.reduce((s, c) => s + (c.totalQuantity || 0) - (c.returnedQuantity || 0), 0),
              color: '#f57f17',
            },
          ]} />
          {data.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center', border: '1px solid #e0e0e0', borderRadius: '8px' }}>
              <Typography sx={{ color: '#2e7d32', fontWeight: 600 }}>
                ✓ No overdue challans. All returns are on time!
              </Typography>
            </Box>
          ) : (
            <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#c62828' }}>
                    {['Challan #','Vendor','Created','Expected Return','Days Overdue',
                      'Total Qty','Returned','Remaining','Return Status'].map(h => (
                      <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}
                        align={['Days Overdue','Total Qty','Returned','Remaining'].includes(h) ? 'right' : 'left'}>
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {data.map((c, i) => (
                    <TableRow key={c.id || i} sx={{ backgroundColor: i % 2 === 0 ? '#fff5f5' : '#fff' }}>
                      <TableCell sx={{ fontWeight: 600, color: '#c62828' }}>{c.challanNumber}</TableCell>
                      <TableCell>{c.vendorName}</TableCell>
                      <TableCell>{fmtDate(c.createdAt)}</TableCell>
                      <TableCell sx={{ color: '#c62828', fontWeight: 600 }}>{fmtDate(c.returnDate)}</TableCell>
                      <TableCell align="right">
                        <Chip label={`${c.daysOverdue}d`} size="small" color="error" variant="outlined" />
                      </TableCell>
                      <TableCell align="right">{c.totalQuantity}</TableCell>
                      <TableCell align="right" sx={{ color: '#2e7d32', fontWeight: 600 }}>
                        {c.returnedQuantity || 0}
                      </TableCell>
                      <TableCell align="right" sx={{ color: '#c62828', fontWeight: 700 }}>
                        {(c.totalQuantity || 0) - (c.returnedQuantity || 0)}
                      </TableCell>
                      <TableCell><StatusChip value={c.returnStatus} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      );
    }

    return null;
  };

  const activeInfo = REPORT_TYPES.find(r => r.key === activeReport) || REPORT_TYPES[0];

  return (
    <Box sx={{ pb: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>Reports</Typography>
        <Typography variant="body2" sx={{ color: '#666' }}>
          View daily, weekly, monthly and vendor-wise reports
        </Typography>
      </Box>

      {/* Report type selector */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {REPORT_TYPES.map(rt => (
          <Grid item xs={6} sm={4} md={2.4} key={rt.key}>
            <Card
              onClick={() => setActiveReport(rt.key)}
              sx={{
                p: 2, textAlign: 'center', cursor: 'pointer',
                border: activeReport === rt.key ? `2px solid ${rt.color}` : '1px solid #e0e0e0',
                backgroundColor: activeReport === rt.key ? rt.color + '18' : '#fff',
                transition: 'all 0.15s',
                '&:hover': { borderColor: rt.color },
              }}
            >
              <Typography variant="body2" sx={{
                fontWeight: activeReport === rt.key ? 700 : 500,
                color: activeReport === rt.key ? rt.color : '#555',
              }}>
                {rt.label}
              </Typography>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Report content card */}
      <Card sx={{ border: '1px solid #e0e0e0' }}>
        <Box sx={{
          p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 2, borderBottom: '1px solid #e0e0e0',
          backgroundColor: activeInfo.color + '10',
        }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: activeInfo.color }}>
            {activeInfo.label} Report
          </Typography>

          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
            {activeReport === 'daily' && (
              <TextField
                type="date" size="small" value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px', backgroundColor: '#fff' }, width: 160 }}
              />
            )}
            <Button variant="outlined" size="small" startIcon={<DownloadIcon />}
              onClick={handleExportCSV} disabled={!reportData || loading}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
              Export CSV
            </Button>
            <Button variant="outlined" size="small" startIcon={<PrintIcon />}
              onClick={() => window.print()} disabled={!reportData || loading}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
              Print
            </Button>
          </Box>
        </Box>

        <Box sx={{ p: 3 }}>
          {renderContent()}
        </Box>
      </Card>
    </Box>
  );
}

export default Reports;
