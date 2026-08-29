import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Card,
  Typography,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  Grid,
  Paper,
  Divider,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import api from '../utils/api';

function CreateQuotationFromChallan({ user, onLogout }) {
  const [challans, setChallans] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChallan, setSelectedChallan] = useState(null);
  const [quotationNotes, setQuotationNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchChallans();
  }, []);

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const response = await api.get('/challans');
      setChallans(response.data.challans || []);
    } catch (err) {
      setError('Error loading challans');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleChallanSelect = (challan) => {
    setSelectedChallan(challan);
    setQuotationNotes(challan.remarks || '');
    setError('');
  };

  const handleCreateQuotation = async () => {
    if (!selectedChallan) {
      setError('Please select a challan');
      return;
    }

    setCreating(true);
    try {
      const challanId = selectedChallan._id || selectedChallan.id;
      const response = await api.post(`/quotations/from-challan/${challanId}`, {
        notes: quotationNotes
      });

      if (response.data.success) {
        setSuccess('Quotation created successfully!');
        setTimeout(() => {
          navigate('/quotations');
        }, 1500);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create quotation');
    } finally {
      setCreating(false);
      setConfirmDialog(false);
    }
  };

  const filteredChallans = challans.filter(c =>
    c.challanNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.vendorName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ pb: 4 }}>
      {/* Page Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>
          Create Quotation from Challan
        </Typography>
        <Typography variant="body2" sx={{ color: '#666' }}>
          Select a challan and create a quotation for billing
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: '8px' }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3, borderRadius: '8px' }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Left Column - Challan Selection */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #e0e0e0' }}>
            <Box sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
                Select Challan
              </Typography>
              <Divider sx={{ mb: 2.5 }} />

              <TextField
                fullWidth
                placeholder="Search by challan # or vendor name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: '#999' }} />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  mb: 2.5,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '8px',
                    backgroundColor: '#f8f9fa',
                  },
                }}
              />

              {filteredChallans.length === 0 ? (
                <Typography variant="body2" sx={{ color: '#999', textAlign: 'center', py: 3 }}>
                  No challans found
                </Typography>
              ) : (
                <Box sx={{ maxHeight: '500px', overflowY: 'auto' }}>
                  {filteredChallans.map((challan) => (
                    <Card
                      key={challan.id}
                      onClick={() => handleChallanSelect(challan)}
                      sx={{
                        p: 2,
                        mb: 1.5,
                        cursor: 'pointer',
                        border: selectedChallan?.id === challan.id ? '2px solid #1565c0' : '1px solid #e0e0e0',
                        backgroundColor: selectedChallan?.id === challan.id ? '#e3f2fd' : 'transparent',
                        '&:hover': {
                          backgroundColor: '#f8f9fa',
                          borderColor: '#1565c0'
                        },
                        transition: 'all 0.2s'
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <Box>
                          <Typography variant="body1" sx={{ fontWeight: 600, color: '#1565c0' }}>
                            {challan.challanNumber}
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#666', mt: 0.5 }}>
                            {challan.vendorName}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#999', mt: 0.5, display: 'block' }}>
                            {new Date(challan.createdAt).toLocaleDateString()}
                          </Typography>
                        </Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#1565c0' }}>
                          ₹{challan.totalAmount.toFixed(2)}
                        </Typography>
                      </Box>
                    </Card>
                  ))}
                </Box>
              )}
            </Box>
          </Card>
        </Grid>

        {/* Right Column - Quotation Details */}
        <Grid item xs={12} md={6}>
          {selectedChallan ? (
            <Card sx={{ border: '1px solid #e0e0e0' }}>
              <Box sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
                  Quotation Details
                </Typography>
                <Divider sx={{ mb: 2.5 }} />

                {/* Challan Summary */}
                <Box sx={{ mb: 3, p: 2, backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: '#666' }}>Challan Number</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                        {selectedChallan.challanNumber}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: '#666' }}>Vendor</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                        {selectedChallan.vendorName}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: '#666' }}>Date</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                        {new Date(selectedChallan.createdAt).toLocaleDateString()}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" sx={{ color: '#666' }}>Total Amount</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: '#1565c0' }}>
                        ₹{selectedChallan.totalAmount.toFixed(2)}
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>

                {/* Items Table */}
                <Typography variant="subtitle2" sx={{ fontWeight: 600, color: '#1a1a1a', mb: 1.5 }}>
                  Items
                </Typography>
                <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px', mb: 2.5 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                        <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Product</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Qty</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Rate</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Amount</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {selectedChallan.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.productName}</TableCell>
                          <TableCell align="right">{item.quantity}</TableCell>
                          <TableCell align="right">₹{item.rate}</TableCell>
                          <TableCell align="right">₹{item.amount.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                        <TableCell colSpan={3} align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>
                          Total:
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>
                          ₹{selectedChallan.totalAmount.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Notes */}
                <TextField
                  fullWidth
                  label="Quotation Notes"
                  multiline
                  rows={3}
                  value={quotationNotes}
                  onChange={(e) => setQuotationNotes(e.target.value)}
                  placeholder="Add any additional notes for the quotation..."
                  sx={{
                    mb: 2.5,
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '8px',
                    },
                  }}
                />

                {/* Action Buttons */}
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    startIcon={<CancelIcon />}
                    onClick={() => navigate('/quotations')}
                    disabled={creating}
                    sx={{
                      textTransform: 'none',
                      fontWeight: 600,
                      borderRadius: '8px',
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={() => setConfirmDialog(true)}
                    disabled={creating}
                    sx={{
                      background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                      textTransform: 'none',
                      fontWeight: 600,
                      borderRadius: '8px',
                    }}
                  >
                    {creating ? <CircularProgress size={24} sx={{ color: 'white' }} /> : 'Create Quotation'}
                  </Button>
                </Box>
              </Box>
            </Card>
          ) : (
            <Card sx={{ border: '1px solid #e0e0e0', p: 4, textAlign: 'center' }}>
              <Typography variant="h6" sx={{ color: '#999', mb: 1 }}>
                Select a Challan
              </Typography>
              <Typography variant="body2" sx={{ color: '#bbb' }}>
                Choose a challan from the list to create a quotation
              </Typography>
            </Card>
          )}
        </Grid>
      </Grid>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog} onClose={() => setConfirmDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#1a1a1a' }}>
          Create Quotation
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography>
            Are you sure you want to create a quotation from challan <strong>{selectedChallan?.challanNumber}</strong>?
          </Typography>
          <Typography variant="body2" sx={{ color: '#666', mt: 1 }}>
            This will create a new quotation with all items from the challan.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            onClick={() => setConfirmDialog(false)}
            variant="outlined"
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreateQuotation}
            variant="contained"
            sx={{
              background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
            }}
          >
            Create Quotation
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default CreateQuotationFromChallan;
