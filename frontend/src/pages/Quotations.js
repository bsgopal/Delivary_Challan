import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, Typography, TextField, Button, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, CircularProgress,
  IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Chip, Alert, Grid, Divider, Paper, FormControl, InputLabel, Select,
  MenuItem, InputAdornment,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import ReceiptIcon from '@mui/icons-material/Receipt';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';

function Quotations({ user }) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);

  // ── challan search/dropdown ──
  const [allChallans, setAllChallans] = useState([]);
  const [loadingChallans, setLoadingChallans] = useState(false);
  const [challanNumber, setChallanNumber] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [foundChallan, setFoundChallan] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [viewQuotation, setViewQuotation] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchQuotations();
    fetchAllChallans();
  }, []);

  const fetchQuotations = async () => {
    try {
      const res = await api.get('/quotations');
      setQuotations(res.data.quotations || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllChallans = async () => {
    setLoadingChallans(true);
    try {
      const res = await api.get('/challans');
      setAllChallans(res.data.challans || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingChallans(false);
    }
  };

  // Select from dropdown
  const handleDropdownSelect = (num) => {
    setChallanNumber(num);
    setSearchError('');
    if (!num) { setFoundChallan(null); return; }
    const found = allChallans.find(c => c.challanNumber === num);
    if (found) setFoundChallan(found);
    else setFoundChallan(null);
  };

  // Search by typing
  const handleSearchChallan = async () => {
    if (!challanNumber.trim()) { setSearchError('Enter a challan number'); return; }
    setSearchLoading(true);
    setSearchError('');
    setFoundChallan(null);
    try {
      const res = await api.get(`/challans/by-number/${challanNumber.trim()}`);
      setFoundChallan(res.data.challan);
    } catch (err) {
      setSearchError(err.response?.data?.error || 'Challan not found');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleCreateQuotation = async () => {
    if (!foundChallan) return;
    setCreating(true);
    setError('');
    try {
      const res = await api.post('/quotations', {
        challanNumber: foundChallan.challanNumber,
        notes,
      });
      if (res.data.success) {
        setSuccess(`Quotation ${res.data.quotation.quotationNumber} created successfully!`);
        setFoundChallan(null);
        setChallanNumber('');
        setNotes('');
        fetchQuotations();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create quotation');
      setTimeout(() => setError(''), 4000);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/quotations/${deleteConfirm}`);
      setQuotations(quotations.filter(q => q.id !== deleteConfirm));
      setDeleteConfirm(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateBilling = (quotation) => {
    navigate('/create-billing', { state: { quotation } });
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ pb: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>Quotations</Typography>
        <Typography variant="body2" sx={{ color: '#666' }}>
          Select or search a challan to create a quotation, then proceed to billing
        </Typography>
      </Box>

      {error   && <Alert severity="error"   sx={{ mb: 3, borderRadius: '8px' }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 3, borderRadius: '8px' }} onClose={() => setSuccess('')}>{success}</Alert>}

      {/* ── Create Quotation ──────────────────────────────────────────── */}
      <Card sx={{ border: '1px solid #e0e0e0', mb: 4 }}>
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
            Create Quotation from Challan
          </Typography>
          <Divider sx={{ mb: 2.5 }} />

          {/* Dropdown */}
          <FormControl fullWidth sx={{ mb: 1.5 }}>
            <InputLabel>Select Challan from List</InputLabel>
            <Select
              value={challanNumber}
              onChange={(e) => handleDropdownSelect(e.target.value)}
              label="Select Challan from List"
              sx={{ borderRadius: '8px' }}
              disabled={loadingChallans}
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

          {/* Search bar */}
          <Grid container spacing={2} alignItems="flex-start" sx={{ mb: 0 }}>
            <Grid item xs={12} sm={7}>
              <TextField
                fullWidth
                label="Challan Number"
                value={challanNumber}
                onChange={(e) => { setChallanNumber(e.target.value); setFoundChallan(null); setSearchError(''); }}
                placeholder="e.g., CH-00001"
                onKeyDown={(e) => e.key === 'Enter' && handleSearchChallan()}
                error={!!searchError}
                helperText={searchError}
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
                startIcon={searchLoading ? <CircularProgress size={16} /> : <SearchIcon />}
                onClick={handleSearchChallan}
                disabled={searchLoading}
                sx={{ height: '56px', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
              >
                {searchLoading ? 'Searching…' : 'Search'}
              </Button>
            </Grid>
          </Grid>

          {/* Challan Preview */}
          {foundChallan && (
            <Box sx={{ mt: 2.5, p: 2.5, backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1565c0', mb: 1.5 }}>
                Challan Found: {foundChallan.challanNumber}
              </Typography>
              <Grid container spacing={2} sx={{ mb: 2 }}>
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

              <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px', mb: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                      {['Product', 'Category', 'Qty', 'Type', 'Rate', 'Amount'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700 }} align={['Qty', 'Rate', 'Amount'].includes(h) ? 'right' : 'left'}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {foundChallan.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.productName}</TableCell>
                        <TableCell>{getCategoryDisplayName(item.category) || '—'}</TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>{item.packagingType || '—'}</TableCell>
                        <TableCell align="right">₹{item.rate}</TableCell>
                        <TableCell align="right">₹{item.amount?.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                      <TableCell colSpan={5} align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>Total:</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>₹{foundChallan.totalAmount?.toFixed(2)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>

              <TextField
                fullWidth
                label="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                multiline
                rows={2}
                sx={{ mb: 2, '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
              />

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => { setFoundChallan(null); setChallanNumber(''); setNotes(''); }}
                  sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                >
                  Clear
                </Button>
                <Button
                  variant="contained"
                  startIcon={creating ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <AddIcon />}
                  onClick={handleCreateQuotation}
                  disabled={creating}
                  sx={{
                    background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: '8px',
                  }}
                >
                  {creating ? 'Creating…' : 'Create Quotation'}
                </Button>
              </Box>
            </Box>
          )}
        </Box>
      </Card>

      {/* ── Quotations List ─────────────────────────────────────────────── */}
      <Card sx={{ border: '1px solid #e0e0e0' }}>
        <Box sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
            All Quotations ({quotations.length})
          </Typography>
          <Divider sx={{ mb: 2 }} />

          {quotations.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" sx={{ color: '#999' }}>
                No quotations yet. Create one from a challan above.
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                    {['Quotation #', 'Challan #', 'Vendor', 'Date', 'Amount', 'Status', 'Actions'].map(h => (
                      <TableCell key={h} sx={{ fontWeight: 700 }} align={h === 'Amount' ? 'right' : h === 'Actions' ? 'center' : 'left'}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {quotations.map((q) => (
                    <TableRow key={q.id} sx={{ '&:hover': { backgroundColor: '#f8f9fa' } }}>
                      <TableCell sx={{ fontWeight: 600, color: '#1565c0' }}>{q.quotationNumber}</TableCell>
                      <TableCell>{q.challanNumber}</TableCell>
                      <TableCell>{q.vendorName}</TableCell>
                      <TableCell>{new Date(q.createdAt).toLocaleDateString('en-IN')}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600 }}>₹{q.totalAmount?.toFixed(2)}</TableCell>
                      <TableCell>
                        <Chip
                          label={q.status}
                          size="small"
                          sx={{
                            backgroundColor: q.status === 'billed' ? '#c8e6c9' : '#fff9c4',
                            color: q.status === 'billed' ? '#2e7d32' : '#f57f17',
                            fontWeight: 600,
                            textTransform: 'capitalize',
                          }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <IconButton size="small" onClick={() => setViewQuotation(q)} title="View" sx={{ color: '#1565c0' }}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        {q.status !== 'billed' && (
                          <IconButton size="small" onClick={() => handleCreateBilling(q)} title="Create Billing" sx={{ color: '#4caf50' }}>
                            <ReceiptIcon fontSize="small" />
                          </IconButton>
                        )}
                        <IconButton size="small" onClick={() => setDeleteConfirm(q.id)} title="Delete" sx={{ color: '#d32f2f' }}>
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Box>
      </Card>

      {/* View Dialog */}
      <Dialog open={!!viewQuotation} onClose={() => setViewQuotation(null)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Quotation Details</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {viewQuotation && (
            <Box>
              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6}><Typography variant="body2"><strong>Quotation #:</strong> {viewQuotation.quotationNumber}</Typography></Grid>
                <Grid item xs={6}><Typography variant="body2"><strong>Challan #:</strong> {viewQuotation.challanNumber}</Typography></Grid>
                <Grid item xs={6}><Typography variant="body2"><strong>Vendor:</strong> {viewQuotation.vendorName}</Typography></Grid>
                <Grid item xs={6}><Typography variant="body2"><strong>Date:</strong> {new Date(viewQuotation.createdAt).toLocaleDateString('en-IN')}</Typography></Grid>
              </Grid>
              <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                      {['Product', 'Qty', 'Type', 'Rate', 'Amount'].map(h => (
                        <TableCell key={h} sx={{ fontWeight: 700 }} align={['Qty', 'Rate', 'Amount'].includes(h) ? 'right' : 'left'}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {viewQuotation.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell>{item.productName}</TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>{item.packagingType}</TableCell>
                        <TableCell align="right">₹{item.rate}</TableCell>
                        <TableCell align="right">₹{item.amount?.toFixed(2)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                      <TableCell colSpan={4} align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>Total:</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>₹{viewQuotation.totalAmount?.toFixed(2)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setViewQuotation(null)} variant="outlined" sx={{ textTransform: 'none', borderRadius: '8px' }}>Close</Button>
          {viewQuotation?.status !== 'billed' && (
            <Button
              onClick={() => { handleCreateBilling(viewQuotation); setViewQuotation(null); }}
              variant="contained"
              startIcon={<ReceiptIcon />}
              sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', textTransform: 'none', borderRadius: '8px' }}
            >
              Create Billing
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Quotation</DialogTitle>
        <DialogContent><Typography>Are you sure you want to delete this quotation?</Typography></DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setDeleteConfirm(null)} variant="outlined" sx={{ textTransform: 'none', borderRadius: '8px' }}>Cancel</Button>
          <Button onClick={handleDelete} variant="contained" color="error" sx={{ textTransform: 'none', borderRadius: '8px' }}>Delete</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Quotations;
