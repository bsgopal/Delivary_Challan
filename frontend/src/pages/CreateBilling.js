import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  TextField, Button, Box, Typography, CircularProgress,
  Select, MenuItem, FormControl, InputLabel, Card, Divider, Grid,
  Paper, Table, TableBody, TableCell, TableContainer, TableRow,
  TableHead, Tabs, Tab, Chip, Alert, InputAdornment,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import SearchIcon from '@mui/icons-material/Search';
import ReceiptIcon from '@mui/icons-material/Receipt';
import AssignmentIcon from '@mui/icons-material/Assignment';
import { useSnackbar } from '../context/SnackbarContext';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';

function CreateBilling() {
  const navigate = useNavigate();
  const location = useLocation();
  const showSnackbar = useSnackbar();

  // Pre-filled from navigation state
  const passedQuotation = location.state?.quotation || null;
  const passedChallan   = location.state?.challan   || null;

  // Tab: 0 = from quotation, 1 = directly from challan
  const [tab, setTab] = useState(passedChallan ? 1 : 0);

  // ── Tab 0: Quotation ─────────────────────────────────────────────────────
  const [allQuotations,      setAllQuotations]      = useState([]);
  const [loadingQuotations,  setLoadingQuotations]  = useState(false);
  const [selectedQuotation,  setSelectedQuotation]  = useState(passedQuotation || null);
  const [quotationSearchTerm, setQuotationSearchTerm] = useState('');
  const [searchingQuotation,  setSearchingQuotation]  = useState(false);
  const [quotationSearchErr,  setQuotationSearchErr]  = useState('');

  // ── Tab 1: Direct Challan ────────────────────────────────────────────────
  const [allChallans,      setAllChallans]      = useState([]);
  const [loadingChallans,  setLoadingChallans]  = useState(false);
  const [foundChallan,     setFoundChallan]     = useState(passedChallan || null);
  const [challanSearchTerm, setChallanSearchTerm] = useState(passedChallan?.challanNumber || '');
  const [searchingChallan,  setSearchingChallan]  = useState(false);
  const [challanSearchErr,  setChallanSearchErr]  = useState('');

  // ── Shared fields ────────────────────────────────────────────────────────
  const [gst,           setGst]           = useState('0');
  const [discount,      setDiscount]      = useState('0');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [paymentEntries, setPaymentEntries] = useState([{ amount: '', paymentMode: 'Cash', notes: '' }]);
  const [notes,         setNotes]         = useState('');
  const [submitting,    setSubmitting]    = useState(false);

  // Derived totals
  const source    = tab === 0 ? selectedQuotation : foundChallan;
  const subtotal  = parseFloat(source?.totalAmount || 0);
  const gstAmt    = subtotal * parseFloat(gst || 0) / 100;
  const discAmt   = parseFloat(discount || 0);
  const total     = subtotal + gstAmt - discAmt;
  const sourceItems = source?.items || [];

  const totalPaid = paymentEntries.reduce((sum, entry) => sum + (parseFloat(entry.amount) || 0), 0);
  const balance = total - totalPaid;

  const addPaymentRow = () => {
    setPaymentEntries([...paymentEntries, { amount: '', paymentMode: 'Cash', notes: '' }]);
  };

  const removePaymentRow = (index) => {
    setPaymentEntries(paymentEntries.filter((_, i) => i !== index));
  };

  // ── Load lists on mount / tab switch ────────────────────────────────────
  useEffect(() => {
    if (tab === 0 && !passedQuotation) fetchQuotations();
    if (tab === 1 && !passedChallan)   fetchChallans();
  }, [tab]);

  const fetchQuotations = async () => {
    setLoadingQuotations(true);
    try {
      const res = await api.get('/quotations');
      const pending = (res.data.quotations || []).filter(q => q.status !== 'billed');
      setAllQuotations(pending);
    } catch {
      showSnackbar('Failed to load quotations', 'error');
    } finally {
      setLoadingQuotations(false);
    }
  };

  const fetchChallans = async () => {
    setLoadingChallans(true);
    try {
      const res = await api.get('/challans');
      setAllChallans(res.data.challans || []);
    } catch {
      // non-critical
    } finally {
      setLoadingChallans(false);
    }
  };

  // ── Quotation tab handlers ───────────────────────────────────────────────
  const handleQuotationDropdown = (id) => {
    setQuotationSearchErr('');
    setQuotationSearchTerm('');
    setSelectedQuotation(allQuotations.find(q => (q._id || q.id) === id) || null);
  };

  const handleQuotationSearch = async () => {
    const term = quotationSearchTerm.trim();
    if (!term) { setQuotationSearchErr('Enter a quotation number'); return; }
    setSearchingQuotation(true);
    setQuotationSearchErr('');
    setSelectedQuotation(null);
    try {
      // Search locally first (already loaded)
      const local = allQuotations.find(q =>
        q.quotationNumber.toLowerCase() === term.toLowerCase() ||
        q.challanNumber.toLowerCase() === term.toLowerCase()
      );
      if (local) { setSelectedQuotation(local); }
      else { setQuotationSearchErr('Quotation not found'); }
    } finally {
      setSearchingQuotation(false);
    }
  };

  // ── Challan tab handlers ─────────────────────────────────────────────────
  const handleChallanDropdown = (num) => {
    setChallanSearchErr('');
    setChallanSearchTerm(num);
    const found = allChallans.find(c => c.challanNumber === num);
    setFoundChallan(found || null);
  };

  const handleChallanSearch = async () => {
    const term = challanSearchTerm.trim();
    if (!term) { setChallanSearchErr('Enter a challan number'); return; }
    setSearchingChallan(true);
    setChallanSearchErr('');
    setFoundChallan(null);
    try {
      const res = await api.get(`/challans/by-number/${term}`);
      setFoundChallan(res.data.challan);
    } catch (err) {
      setChallanSearchErr(err.response?.data?.error || 'Challan not found');
    } finally {
      setSearchingChallan(false);
    }
  };

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (tab === 0) {
        if (!selectedQuotation) {
          showSnackbar('Please select a quotation', 'error');
          setSubmitting(false);
          return;
        }
        const res = await api.post('/billings', {
          quotationId:   selectedQuotation._id || selectedQuotation.id,
          gst:           parseFloat(gst)      || 0,
          discount:      parseFloat(discount) || 0,
          paymentStatus,
          newPayments:   paymentEntries.filter(e => parseFloat(e.amount) > 0),
          notes,
        });
        if (res.data.success) {
          showSnackbar(`Invoice ${res.data.billing.invoiceNumber} created!`, 'success');
          setTimeout(() => navigate('/billings'), 1200);
        }
      } else {
        if (!foundChallan) {
          showSnackbar('Please select or search a challan first', 'error');
          setSubmitting(false);
          return;
        }
        const res = await api.post('/billings/from-challan', {
          challanNumber: foundChallan.challanNumber,
          gst:           parseFloat(gst)      || 0,
          discount:      parseFloat(discount) || 0,
          paymentStatus,
          newPayments:   paymentEntries.filter(e => parseFloat(e.amount) > 0),
          notes,
        });
        if (res.data.success) {
          showSnackbar(`Invoice ${res.data.billing.invoiceNumber} created!`, 'success');
          setTimeout(() => navigate('/billings'), 1200);
        }
      }
    } catch (err) {
      showSnackbar(err.response?.data?.error || 'Failed to create invoice', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const resetTab = () => {
    setSelectedQuotation(null);
    setFoundChallan(null);
    setChallanSearchTerm('');
    setQuotationSearchTerm('');
    setChallanSearchErr('');
    setQuotationSearchErr('');
  };

  return (
    <Box sx={{ pb: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>Create Invoice</Typography>
        <Typography variant="body2" sx={{ color: '#666' }}>
          Create an invoice from a quotation or directly from a challan
        </Typography>
      </Box>

      <form onSubmit={handleSubmit}>

        {/* ── Mode Tabs ── */}
        <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
          <Box sx={{ borderBottom: '1px solid #e0e0e0' }}>
            <Tabs
              value={tab}
              onChange={(_, v) => { setTab(v); resetTab(); }}
              sx={{ px: 2, '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.95rem' } }}
            >
              <Tab icon={<AssignmentIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="From Quotation" value={0} />
              <Tab icon={<ReceiptIcon    sx={{ fontSize: 18 }} />} iconPosition="start" label="Directly from Challan" value={1} />
            </Tabs>
          </Box>

          <Box sx={{ p: 3 }}>

            {/* ════════ TAB 0 — Quotation ════════ */}
            {tab === 0 && (
              <>
                {passedQuotation ? (
                  // Pre-filled from navigation
                  <Box sx={{ p: 2, backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9' }}>
                    <Typography variant="body1" sx={{ fontWeight: 600, color: '#1565c0' }}>
                      {passedQuotation.quotationNumber} — {passedQuotation.vendorName}
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#666', mt: 0.5 }}>
                      Challan: {passedQuotation.challanNumber} &nbsp;|&nbsp; Total: ₹{passedQuotation.totalAmount?.toFixed(2)}
                    </Typography>
                  </Box>
                ) : (
                  <>
                    {/* Dropdown */}
                    <FormControl fullWidth sx={{ mb: 1.5 }} disabled={loadingQuotations}>
                      <InputLabel>Select Quotation from List</InputLabel>
                      <Select
                        value={(selectedQuotation?._id || selectedQuotation?.id) || ''}
                        onChange={(e) => handleQuotationDropdown(e.target.value)}
                        label="Select Quotation from List"
                        sx={{ borderRadius: '8px' }}
                      >
                        <MenuItem value="">— Select a Quotation —</MenuItem>
                        {allQuotations.map((q) => {
                          const qId = q._id || q.id;
                          return (
                            <MenuItem key={qId} value={qId}>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {q.quotationNumber} — {q.vendorName}
                                </Typography>
                                <Typography variant="caption" sx={{ color: '#999' }}>
                                  Challan: {q.challanNumber} · ₹{q.totalAmount?.toFixed(2)}
                                </Typography>
                              </Box>
                            </MenuItem>
                          );
                        })}
                      </Select>
                      {loadingQuotations && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                          <CircularProgress size={14} />
                          <Typography variant="caption" sx={{ color: '#999' }}>Loading quotations…</Typography>
                        </Box>
                      )}
                      {!loadingQuotations && allQuotations.length === 0 && (
                        <Alert severity="info" sx={{ mt: 1.5, borderRadius: '8px' }}>
                          No pending quotations. Create one from the Quotations page, or use the "Directly from Challan" tab.
                        </Alert>
                      )}
                    </FormControl>

                    <Divider sx={{ my: 1.5 }}>
                      <Typography variant="caption" sx={{ color: '#999', px: 1 }}>OR search by number</Typography>
                    </Divider>

                    <Grid container spacing={2} alignItems="flex-start">
                      <Grid item xs={12} sm={7}>
                        <TextField
                          fullWidth
                          label="Quotation / Challan Number"
                          value={quotationSearchTerm}
                          onChange={(e) => { setQuotationSearchTerm(e.target.value); setQuotationSearchErr(''); }}
                          placeholder="e.g., QT-00001 or CH-00001"
                          onKeyDown={(e) => e.key === 'Enter' && handleQuotationSearch()}
                          error={!!quotationSearchErr}
                          helperText={quotationSearchErr}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <SearchIcon sx={{ color: '#aaa', fontSize: 18 }} />
                              </InputAdornment>
                            ),
                          }}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        <Button
                          fullWidth
                          variant="outlined"
                          startIcon={searchingQuotation ? <CircularProgress size={16} /> : <SearchIcon />}
                          onClick={handleQuotationSearch}
                          disabled={searchingQuotation}
                          sx={{ height: '56px', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                        >
                          {searchingQuotation ? 'Searching…' : 'Search'}
                        </Button>
                      </Grid>
                    </Grid>

                    {/* Selected quotation preview */}
                    {selectedQuotation && (
                      <Box sx={{ mt: 2, p: 2, backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9' }}>
                        <Typography variant="body1" sx={{ fontWeight: 700, color: '#1565c0' }}>
                          {selectedQuotation.quotationNumber} — {selectedQuotation.vendorName}
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#666', mt: 0.5 }}>
                          Challan: {selectedQuotation.challanNumber} &nbsp;|&nbsp; Total: ₹{selectedQuotation.totalAmount?.toFixed(2)}
                        </Typography>
                      </Box>
                    )}
                  </>
                )}
              </>
            )}

            {/* ════════ TAB 1 — Direct Challan ════════ */}
            {tab === 1 && (
              <>
                {passedChallan ? (
                  <Box sx={{ p: 2, backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9' }}>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: '#1565c0' }}>{passedChallan.challanNumber}</Typography>
                    <Typography variant="body2" sx={{ color: '#666', mt: 0.5 }}>
                      {passedChallan.vendorName} · ₹{passedChallan.totalAmount?.toFixed(2)}
                    </Typography>
                  </Box>
                ) : (
                  <>
                    {/* Dropdown */}
                    <FormControl fullWidth sx={{ mb: 1.5 }} disabled={loadingChallans}>
                      <InputLabel>Select Challan from List</InputLabel>
                      <Select
                        value={foundChallan?.challanNumber || ''}
                        onChange={(e) => handleChallanDropdown(e.target.value)}
                        label="Select Challan from List"
                        sx={{ borderRadius: '8px' }}
                      >
                        <MenuItem value="">— Select a Challan —</MenuItem>
                        {allChallans.map((c) => (
                          <MenuItem key={c.id} value={c.challanNumber}>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {c.challanNumber} — {c.vendorName}
                              </Typography>
                              <Typography variant="caption" sx={{ color: '#999' }}>
                                {new Date(c.createdAt).toLocaleDateString('en-IN')} · Qty: {c.totalQuantity} · ₹{c.totalAmount?.toFixed(2)}
                              </Typography>
                            </Box>
                          </MenuItem>
                        ))}
                      </Select>
                      {loadingChallans && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                          <CircularProgress size={14} />
                          <Typography variant="caption" sx={{ color: '#999' }}>Loading challans…</Typography>
                        </Box>
                      )}
                    </FormControl>

                    <Divider sx={{ my: 1.5 }}>
                      <Typography variant="caption" sx={{ color: '#999', px: 1 }}>OR type challan number</Typography>
                    </Divider>

                    <Grid container spacing={2} alignItems="flex-start">
                      <Grid item xs={12} sm={7}>
                        <TextField
                          fullWidth
                          label="Challan Number"
                          value={challanSearchTerm}
                          onChange={(e) => { setChallanSearchTerm(e.target.value); setChallanSearchErr(''); setFoundChallan(null); }}
                          placeholder="e.g., CH-00001"
                          onKeyDown={(e) => e.key === 'Enter' && handleChallanSearch()}
                          error={!!challanSearchErr}
                          helperText={challanSearchErr}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <SearchIcon sx={{ color: '#aaa', fontSize: 18 }} />
                              </InputAdornment>
                            ),
                          }}
                          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                        />
                      </Grid>
                      <Grid item xs={12} sm={3}>
                        <Button
                          fullWidth
                          variant="outlined"
                          startIcon={searchingChallan ? <CircularProgress size={16} /> : <SearchIcon />}
                          onClick={handleChallanSearch}
                          disabled={searchingChallan}
                          sx={{ height: '56px', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                        >
                          {searchingChallan ? 'Searching…' : 'Search'}
                        </Button>
                      </Grid>
                    </Grid>
                  </>
                )}

                {/* Found challan preview */}
                {foundChallan && (
                  <Box sx={{ mt: 2, p: 2, backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="body1" sx={{ fontWeight: 700, color: '#1565c0' }}>
                        {foundChallan.challanNumber}
                      </Typography>
                      <Chip
                        label={foundChallan.returnStatus?.replace(/_/g, ' ')}
                        size="small"
                        sx={{
                          backgroundColor: foundChallan.returnStatus === 'fully_returned' ? '#c8e6c9' : '#fff9c4',
                          color:           foundChallan.returnStatus === 'fully_returned' ? '#2e7d32' : '#f57f17',
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      />
                    </Box>
                    <Grid container spacing={1.5}>
                      {[
                        { label: 'Vendor',      value: foundChallan.vendorName },
                        { label: 'Created',     value: new Date(foundChallan.createdAt).toLocaleDateString('en-IN') },
                        { label: 'Return Date', value: new Date(foundChallan.returnDate).toLocaleDateString('en-IN') },
                        { label: 'Total Qty',   value: foundChallan.totalQuantity },
                      ].map(({ label, value }) => (
                        <Grid item xs={6} sm={3} key={label}>
                          <Typography variant="caption" sx={{ color: '#666' }}>{label}</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>{value}</Typography>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
              </>
            )}
          </Box>
        </Card>

        {/* ── Items preview ── */}
        {sourceItems.length > 0 && (
          <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>Items</Typography>
              <Divider sx={{ mb: 2 }} />
              <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                      {['Product', 'Category', 'Qty', 'Type', 'Rate', 'Amount'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700 }}
                          align={['Qty', 'Rate', 'Amount'].includes(h) ? 'right' : 'left'}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {sourceItems.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell sx={{ fontWeight: 600 }}>{item.productName}</TableCell>
                        <TableCell>{getCategoryDisplayName(item.category) || '—'}</TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>{item.packagingType || '—'}</TableCell>
                        <TableCell align="right">₹{parseFloat(item.rate || 0).toFixed(2)}</TableCell>
                        <TableCell align="right">₹{parseFloat(item.amount ?? (item.quantity * item.rate) ?? 0).toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                      <TableCell colSpan={5} align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>Subtotal:</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>₹{subtotal.toFixed(2)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          </Card>
        )}

        {/* ── Amount details ── */}
        <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>Amount Details</Typography>
            <Divider sx={{ mb: 2.5 }} />
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="GST (%)" type="number" value={gst}
                  onChange={(e) => setGst(e.target.value)} disabled={submitting}
                  inputProps={{ step: '0.01', min: '0' }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Discount (₹)" type="number" value={discount}
                  onChange={(e) => setDiscount(e.target.value)} disabled={submitting}
                  inputProps={{ step: '0.01', min: '0' }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Grid>
            </Grid>

            <Box sx={{ mt: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5 }}>Received Payments</Typography>
              {paymentEntries.map((entry, index) => (
                <Grid container spacing={2} key={index} sx={{ mb: 1.5 }} alignItems="flex-start">
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth label="Amount (₹)" type="number" size="small"
                      value={entry.amount}
                      onChange={(e) => {
                        const updated = [...paymentEntries];
                        updated[index].amount = e.target.value;
                        setPaymentEntries(updated);
                      }}
                    />
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Mode</InputLabel>
                      <Select
                        value={entry.paymentMode}
                        label="Mode"
                        onChange={(e) => {
                          const updated = [...paymentEntries];
                          updated[index].paymentMode = e.target.value;
                          setPaymentEntries(updated);
                        }}
                      >
                        <MenuItem value="Cash">Cash</MenuItem>
                        <MenuItem value="UPI / PhonePe / GPay">UPI / PhonePe / GPay</MenuItem>
                        <MenuItem value="Bank Transfer">Bank Transfer</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={4}>
                    <Button color="error" onClick={() => removePaymentRow(index)} disabled={paymentEntries.length === 1}>Remove</Button>
                  </Grid>
                </Grid>
              ))}
              <Button size="small" startIcon={<AddIcon />} onClick={addPaymentRow}>
                Add Another Mode
              </Button>
            </Box>

            <Box sx={{ mt: 3 }}>
              <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                <Table size="small">
                  <TableBody>
                    {[
                      { label: 'Subtotal',       value: `₹${subtotal.toFixed(2)}`,       color: undefined,  sign: '' },
                      { label: `GST (${gst}%)`,  value: `+₹${gstAmt.toFixed(2)}`,        color: undefined,  sign: '' },
                      { label: 'Discount',        value: `-₹${discAmt.toFixed(2)}`,       color: '#d32f2f',  sign: '' },
                    ].map(({ label, value, color }) => (
                      <TableRow key={label}>
                        <TableCell sx={{ fontWeight: 700 }}>{label}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, color: color || 'inherit' }}>{value}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                      <TableCell sx={{ fontWeight: 700, color: '#1565c0', fontSize: '1.05rem' }}>Total</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0', fontSize: '1.05rem' }}>₹{total.toFixed(2)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Paid Amount</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: '#2e7d32' }}>₹{totalPaid.toFixed(2)}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Balance Due</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: balance > 0 ? '#c62828' : '#2e7d32' }}>₹{balance.toFixed(2)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          </Box>
        </Card>

        {/* ── Payment & Notes ── */}
        <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>Payment & Notes</Typography>
            <Divider sx={{ mb: 2.5 }} />
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth disabled={submitting}>
                  <InputLabel>Payment Status</InputLabel>
                  <Select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    label="Payment Status"
                    sx={{ borderRadius: '8px' }}
                  >
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Notes (optional)" value={notes}
                  onChange={(e) => setNotes(e.target.value)} disabled={submitting}
                  placeholder="Any additional notes…"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Grid>
            </Grid>
          </Box>
        </Card>

        {/* ── Actions ── */}
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button
            variant="outlined"
            startIcon={<CancelIcon />}
            onClick={() => navigate('/billings')}
            disabled={submitting}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={submitting ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <SaveIcon />}
            type="submit"
            disabled={submitting || (tab === 0 ? !selectedQuotation : !foundChallan)}
            sx={{
              background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
              minWidth: 160,
            }}
          >
            {submitting ? 'Creating…' : 'Create Invoice'}
          </Button>
        </Box>
      </form>
    </Box>
  );
}

export default CreateBilling;
