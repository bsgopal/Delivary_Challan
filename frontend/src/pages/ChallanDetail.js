import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Card,
  Grid,
  Divider,
  Stack,
} from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import DownloadIcon from '@mui/icons-material/Download';
import PrintIcon from '@mui/icons-material/Print';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';

function ChallanDetail({ user }) {
  const { challanId } = useParams();
  const [challan, setChallan] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    vendorName: '',
    vendorMobile: '',
    gstNumber: '',
    address: '',
    remarks: '',
    status: 'active',
    returnDate: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchChallanDetails();
    fetchCategories();
  }, [challanId]);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/packaging-categories');
      if (res.data.success) setCategories(res.data.categories || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchChallanDetails = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/challans/detail/${challanId}`);
      
      const c = response.data.challan;
      setChallan(c);
      
      setFormData({
        vendorName: c.vendorName || '',
        vendorMobile: c.vendorMobile || '',
        gstNumber: c.gstNumber || '',
        address: c.address || '',
        remarks: c.remarks || '',
        status: c.status || 'active',
        returnDate: c.returnDate ? c.returnDate.split('T')[0] : '',
      });
    } catch (err) {
      setError('Failed to load challan details');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async () => {
    try {
      setError('');
      setSuccess('');
      const response = await api.put(`/challans/${challanId}`, formData);
      if (response.data.success) {
        setChallan(response.data.challan);
        setEditing(false);
        setSuccess('Challan updated successfully');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update challan');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!challan) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ borderRadius: '8px' }}>Challan not found</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/challans')} sx={{ mt: 2 }}>
          Back to Challans
        </Button>
      </Container>
    );
  }

  const isClosed = challan.returnStatus === 'fully_returned' || challan.status === 'closed';

  const getCategoryName = (catId) => {
    return getCategoryDisplayName(catId, categories);
  };

  const handleExportCSV = () => {
    if (!challan) return;
    let rows = [];
    const filename = `challan-${challan.challanNumber}.csv`;
    rows.push(['Challan #', 'Vendor', 'Created Date', 'Item Name', 'Category', 'Quantity', 'Packaging Type', 'Rate (₹)', 'Amount (₹)', 'Status']);
    (challan.items || []).forEach(i => {
      rows.push([
        challan.challanNumber, challan.vendorName, new Date(challan.createdAt).toLocaleDateString('en-IN'),
        i.productName || '—', getCategoryDisplayName(i.category, categories) || '—',
        i.quantity || 0, getCategoryDisplayName(i.packagingType, categories) || i.packagingType || 'Piece',
        (i.rate || 0).toFixed(2), (i.amount || (i.quantity * i.rate) || 0).toFixed(2), challan.status
      ]);
    });
    const csv = rows.map(r => r.map(v => `"${v != null ? v : ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ pb: 2 }}>
      {/* Back Button and Page Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Box>
          <Button 
            startIcon={<ArrowBackIcon />} 
            onClick={() => navigate('/challans')}
            size="small"
            sx={{ textTransform: 'none', mb: 0.5, color: '#007185' }}
          >
            Back to Challans
          </Button>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f1111' }}>
            Challan #{challan.challanNumber}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            color="secondary"
            startIcon={<DownloadIcon />}
            onClick={handleExportCSV}
            size="small"
          >
            Export CSV
          </Button>
          <Button
            variant="outlined"
            startIcon={<PrintIcon />}
            onClick={() => window.open(`/challan/${challan.id || challan._id || challanId}/print`, '_blank')}
            size="small"
            sx={{ color: '#0f1111', borderColor: '#d5d9d9' }}
          >
            Print / PDF
          </Button>
          {!editing ? (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={() => setEditing(true)}
              disabled={isClosed}
              sx={{
                background: isClosed ? '#ccc' : 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '8px',
              }}
            >
              Edit Details
            </Button>
          ) : (
            <>
              <Button
                variant="contained"
                startIcon={<SaveIcon />}
                onClick={handleUpdate}
                sx={{
                  background: 'linear-gradient(135deg, #2e7d32 0%, #1b5e20 100%)',
                  textTransform: 'none',
                  fontWeight: 600,
                  borderRadius: '8px',
                }}
              >
                Save
              </Button>
              <Button
                variant="outlined"
                startIcon={<CancelIcon />}
                onClick={() => setEditing(false)}
                sx={{
                  textTransform: 'none',
                  fontWeight: 600,
                  borderRadius: '8px',
                }}
              >
                Cancel
              </Button>
            </>
          )}
        </Box>
      </Box>

      {/* Warning/Success Banner */}
      {isClosed && (
        <Alert severity="info" sx={{ mb: 3, borderRadius: '8px', fontWeight: 600 }}>
          Challan is closed and fully returned the products
        </Alert>
      )}
      {error && <Alert severity="error" sx={{ mb: 3, borderRadius: '8px' }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 3, borderRadius: '8px' }}>{success}</Alert>}

      <Grid container spacing={3}>
        {/* Left Side: Challan & Vendor Info */}
        <Grid item xs={12} md={6}>
          {/* Challan Info Card */}
          <Card sx={{ border: '1px solid #e0e0e0', mb: 3, height: '100%' }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
                Challan Info
              </Typography>
              <Divider sx={{ mb: 2.5 }} />
              <Stack spacing={2.5}>
                <TextField
                  label="Challan Number"
                  value={challan.challanNumber}
                  disabled
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
                <TextField
                  label="Date"
                  value={new Date(challan.createdAt).toLocaleDateString()}
                  disabled
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
                <TextField
                  label="Return Date"
                  type="date"
                  value={formData.returnDate}
                  onChange={(e) => setFormData({ ...formData, returnDate: e.target.value })}
                  disabled={!editing}
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
                <FormControl fullWidth disabled={!editing}>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    label="Status"
                    sx={{ borderRadius: '8px' }}
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="closed">Closed</MenuItem>
                  </Select>
                </FormControl>
              </Stack>
            </Box>
          </Card>
        </Grid>

        {/* Right Side: Vendor details */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #e0e0e0', height: '100%' }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
                Vendor Details
              </Typography>
              <Divider sx={{ mb: 2.5 }} />
              <Stack spacing={2.5}>
                <TextField
                  label="Vendor Name"
                  value={formData.vendorName}
                  onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
                  disabled={!editing}
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
                <TextField
                  label="Vendor Mobile"
                  value={formData.vendorMobile}
                  onChange={(e) => setFormData({ ...formData, vendorMobile: e.target.value })}
                  disabled={!editing}
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
                <TextField
                  label="GST Number"
                  value={formData.gstNumber}
                  onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
                  disabled={!editing}
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
                <TextField
                  label="Vendor Address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  disabled={!editing}
                  multiline
                  rows={2}
                  fullWidth
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Stack>
            </Box>
          </Card>
        </Grid>

        {/* Table items */}
        <Grid item xs={12}>
          <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
                Items
              </Typography>
              <Divider sx={{ mb: 2.5 }} />
              <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                      <TableCell sx={{ fontWeight: 700 }}>S.No</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Product Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Quantity</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Packaging Type</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Rate</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>Amount</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {challan.items.map((item, index) => (
                      <TableRow key={item.id || index} sx={{ '&:hover': { backgroundColor: '#f8f9fa' } }}>
                        <TableCell sx={{ color: '#666' }}>{index + 1}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{item.productName}</TableCell>
                        <TableCell>
                          {item.category ? (
                            <Chip 
                              label={getCategoryName(item.category)} 
                              size="small" 
                              sx={{ backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 600 }} 
                            />
                          ) : (
                            <Typography variant="body2" sx={{ color: '#bbb' }}>—</Typography>
                          )}
                        </TableCell>
                        <TableCell align="right">{item.quantity}</TableCell>
                        <TableCell sx={{ textTransform: 'capitalize' }}>
                          {getCategoryDisplayName(item.packagingType, categories) || 'Piece'}
                        </TableCell>
                        <TableCell align="right">₹{item.rate.toFixed(2)}</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, color: '#1565c0' }}>
                          ₹{item.amount.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                      <TableCell colSpan={6} align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>
                        Total Amount:
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0', fontSize: '1.05rem' }}>
                        ₹{challan.totalAmount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          </Card>
        </Grid>

        {/* Remarks/Notes */}
        <Grid item xs={12}>
          <Card sx={{ border: '1px solid #e0e0e0' }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
                Additional Notes / Remarks
              </Typography>
              <Divider sx={{ mb: 2.5 }} />
              <TextField
                label="Remarks"
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                disabled={!editing}
                multiline
                rows={3}
                fullWidth
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
              />
            </Box>
          </Card>
        </Grid>

        {/* Return Collection History */}
        <Grid item xs={12}>
          <Card sx={{ border: '1px solid #e0e0e0' }}>
            <Box sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <TimelineIcon sx={{ color: '#1565c0' }} />
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a' }}>
                  Return Collection History
                </Typography>
                {challan.returnHistory && challan.returnHistory.length > 0 && (
                  <Chip
                    label={`${challan.returnHistory.length} collection${challan.returnHistory.length > 1 ? 's' : ''}`}
                    size="small"
                    sx={{ backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 700 }}
                  />
                )}
              </Box>
              <Divider sx={{ mb: 2.5 }} />

              {/* Summary row */}
              <Box sx={{
                display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2.5, p: 2,
                backgroundColor: '#f4f8fd', borderRadius: 2, border: '1px solid #bbdefb',
              }}>
                {[
                  { label: 'Total Qty',       value: challan.totalQuantity,                                             color: '#333' },
                  { label: 'Total Returned',  value: challan.returnedQuantity || 0,                                     color: '#1565c0' },
                  { label: 'Remaining',       value: (challan.totalQuantity || 0) - (challan.returnedQuantity || 0),    color: '#c62828' },
                  { label: 'Collections',     value: challan.returnHistory?.length || 0,                                color: '#2e7d32' },
                ].map(({ label, value, color }) => (
                  <Box key={label} sx={{ textAlign: 'center', flex: '1 1 100px' }}>
                    <Typography variant="caption" sx={{ color: '#888', display: 'block' }}>{label}</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700, color }}>{value}</Typography>
                  </Box>
                ))}
              </Box>

              {/* History table */}
              {!challan.returnHistory || challan.returnHistory.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4, color: '#bbb' }}>
                  <TimelineIcon sx={{ fontSize: 40, mb: 1, color: '#ddd' }} />
                  <Typography variant="body2" sx={{ color: '#aaa' }}>
                    No return collections recorded yet.
                  </Typography>
                  <Typography variant="caption" sx={{ color: '#bbb' }}>
                    Collections will appear here when you update return status from Return Tracking.
                  </Typography>
                </Box>
              ) : (
                <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#1565c0' }}>
                        {['#', 'Collection Date', 'Collected (this time)', 'Total Returned', 'Remaining After', 'Status', 'On Time?', 'Notes'].map(h => (
                          <TableCell key={h} sx={{ color: '#fff', fontWeight: 700, whiteSpace: 'nowrap' }}>{h}</TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {[...challan.returnHistory].reverse().map((h, idx) => {
                        const collectedEntry = h.collectedThisSession ?? h.returnedQuantity ?? 0;
                        const cumulative     = h.returnedQuantity ?? 0;
                        const remainAfter    = challan.totalQuantity - cumulative;
                        const statusColors   = {
                          fully_returned:     { bg: '#c8e6c9', color: '#2e7d32' },
                          partially_returned: { bg: '#fff9c4', color: '#f57f17' },
                          not_returned:       { bg: '#ffcdd2', color: '#c62828' },
                        };
                        const sc = statusColors[h.returnStatus] || { bg: '#e0e0e0', color: '#555' };
                        return (
                          <TableRow key={h.id || idx}
                            sx={{ backgroundColor: idx % 2 === 0 ? '#fff' : '#f8f9fa' }}
                          >
                            <TableCell sx={{ color: '#888', fontWeight: 600 }}>
                              {challan.returnHistory.length - idx}
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>
                              {h.collectionDate
                                ? new Date(h.collectionDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                                : new Date(h.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: '#1565c0' }}>
                                {collectedEntry} pcs
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {cumulative} pcs
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: remainAfter === 0 ? '#2e7d32' : '#c62828' }}>
                                {remainAfter} pcs
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={h.returnStatus.replace(/_/g, ' ')}
                                size="small"
                                sx={{ backgroundColor: sc.bg, color: sc.color, fontWeight: 600, textTransform: 'capitalize' }}
                              />
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={h.isLate ? 'Late' : 'On Time'}
                                size="small"
                                sx={{
                                  backgroundColor: h.isLate ? '#ffcdd2' : '#c8e6c9',
                                  color: h.isLate ? '#c62828' : '#2e7d32',
                                  fontWeight: 700,
                                }}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="caption" sx={{ color: '#777', fontStyle: h.notes ? 'normal' : 'italic' }}>
                                {h.notes || '—'}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              {/* Quick link to return tracking */}
              {challan.returnStatus !== 'fully_returned' && (
                <Box sx={{ mt: 2, textAlign: 'right' }}>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => navigate('/return-tracking', { state: { editChallanId: challan.id } })}
                    sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
                  >
                    Update Return Status →
                  </Button>
                </Box>
              )}
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default ChallanDetail;
