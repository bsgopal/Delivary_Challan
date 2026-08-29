import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, TextField, Button, Typography, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Alert, CircularProgress,
  Card, Divider, Paper, Grid, Autocomplete, Select, MenuItem,
  FormControl, InputLabel, Chip,
} from '@mui/material';
import { useSnackbar } from '../context/SnackbarContext';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import RefreshIcon from '@mui/icons-material/Refresh';
import InventoryIcon from '@mui/icons-material/Inventory';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';

function CreateChallan({ user }) {
  const companyName = localStorage.getItem('companyName') || 'Renic Garments ERP';
  const [challanNumber, setChallanNumber] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  // returnDate removed from UI as per requirement
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [vendorAddress, setVendorAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [currentItem, setCurrentItem] = useState({
    productName: '',
    category: '',
    quantity: '',
    packagingType: 'piece',
    rate: '',
  });
  const [loading, setLoading] = useState(false);
  const [loadingVendors, setLoadingVendors] = useState(true);
  const showSnackbar = useSnackbar();
  const navigate = useNavigate();

  useEffect(() => {
    fetchVendors();
    fetchProducts();
    fetchCategories();
    generateChallanNumber();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get('/packaging-categories');
      if (res.data.success) setCategories(res.data.categories || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchVendors = async () => {
    try {
      setLoadingVendors(true);
      const response = await api.get('/vendors');
      setVendors(response.data.vendors || []);
    } catch (err) {
      showSnackbar('Error loading vendors', 'error');
    } finally {
      setLoadingVendors(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data.products || []);
    } catch (err) {
      console.error('Error loading products:', err);
    }
  };

  const generateChallanNumber = async () => {
    try {
      const response = await api.get('/settings');
      if (response.data.success) {
        const config = response.data.settings.challanNumberConfig;
        const number = String(config.nextNumber).padStart(config.padLength, '0');
        setChallanNumber(`${config.prefix}${config.separator}${number}${config.suffix}`);
      }
    } catch (err) {
      console.error('Error generating challan number:', err);
    }
  };

  const handleVendorChange = (event, value) => {
    setSelectedVendor(value || null);
    setVendorAddress(value?.address || '');
  };

  // When a product is selected from dropdown, auto-fill fields
  const handleProductSelect = (event, product) => {
    if (typeof product === 'string') {
      setSelectedProduct(null);
      setCurrentItem(prev => ({ ...prev, productName: product }));
      return;
    }
    setSelectedProduct(product || null);
    if (product) {
      const catName = getCategoryDisplayName(product.category, categories);
      setCurrentItem(prev => ({
        ...prev,
        productName: product.productName || '',
        category: catName || product.category || '',
        rate: product.defaultRate > 0 ? String(product.defaultRate) : prev.rate,
      }));
    } else {
      setCurrentItem(prev => ({ ...prev, productName: '', category: '', rate: '' }));
    }
  };

  const handleAddItem = () => {
    if (!currentItem.productName || !currentItem.quantity || !currentItem.rate) {
      showSnackbar('Please fill product name, quantity and rate', 'error');
      return;
    }
    if (parseFloat(currentItem.quantity) <= 0) {
      showSnackbar('Quantity must be greater than 0', 'error');
      return;
    }

    setItems([...items, { ...currentItem, id: Date.now() }]);
    setSelectedProduct(null);
    setCurrentItem({ productName: '', category: '', quantity: '', packagingType: 'piece', rate: '' });
  };

  const handleRemoveItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedVendor || items.length === 0) {
      showSnackbar('Please select a vendor and add at least one item', 'error');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/challans', {
        userId: user?._id || user?.id,
        challanNumber: challanNumber,
        vendorId: selectedVendor._id || selectedVendor.id,
        vendorName: selectedVendor.vendorName,
        vendorMobile: selectedVendor.mobile,
        gstNumber: selectedVendor.gstNumber,
        address: vendorAddress,
        items: items.map(({ id, ...item }) => item),
        remarks: notes,
      });

      if (response.data.success) {
        showSnackbar('Challan created successfully', 'success');
        setTimeout(() => navigate('/challans'), 1200);
      }
    } catch (err) {
      showSnackbar(err.response?.data?.error || 'Failed to create challan', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getCategoryName = (catId) => {
    return getCategoryDisplayName(catId, categories);
  };

  const totalAmount = items.reduce((sum, item) => sum + (parseFloat(item.quantity) * parseFloat(item.rate)), 0);

  return (
    <Box sx={{ pb: 2 }}>
      {/* Header */}
      <Box sx={{ mb: 1.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f1111' }}>
          Create Delivery Challan
        </Typography>
        <Typography variant="caption" sx={{ color: '#565959' }}>
          {companyName} • Fill in the details below to create a new delivery challan
        </Typography>
      </Box>

      <form onSubmit={handleSubmit}>
        {/* Challan Information */}
        <Card sx={{ border: '1px solid #d5d9d9', mb: 1.5 }}>
          <Box sx={{ p: 1.5 }}>
            <Typography variant="body1" sx={{ fontWeight: 800, color: '#0f1111', mb: 1 }}>
              Challan Information
            </Typography>
            <Divider sx={{ mb: 1.5 }} />
            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Challan Number"
                  value={challanNumber}
                  InputProps={{ readOnly: true }}
                  disabled
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '4px', backgroundColor: '#f3f3f3' } }}
                  helperText="Auto-generated"
                />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  size="small"
                  label="Date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  disabled={loading}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '4px' } }}
                />
              </Grid>
            </Grid>
          </Box>
        </Card>

        {/* Vendor Details */}
        <Card sx={{ border: '1px solid #d5d9d9', mb: 1.5 }}>
          <Box sx={{ p: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="body1" sx={{ fontWeight: 800, color: '#0f1111' }}>
                Vendor Details
              </Typography>
              <Box sx={{ display: 'flex', gap: 1 }}>
                {selectedVendor && (
                  <Button
                    size="small"
                    color="error"
                    onClick={() => {
                      setSelectedVendor(null);
                      setVendorAddress('');
                    }}
                    sx={{ fontWeight: 700 }}
                  >
                    Clear Vendor
                  </Button>
                )}
                <Button size="small" startIcon={<RefreshIcon />} onClick={fetchVendors} disabled={loadingVendors} sx={{ color: '#007185' }}>
                  Refresh
                </Button>
              </Box>
            </Box>
            <Divider sx={{ mb: 1.5 }} />
            <Grid container spacing={1.5}>
              <Grid item xs={12} sm={6}>
                {loadingVendors ? (
                  <CircularProgress size={24} />
                ) : (
                  <Autocomplete
                    options={vendors}
                    getOptionLabel={(option) => {
                      if (!option) return '';
                      if (typeof option === 'string') return option;
                      return `${option.vendorName || ''} (${option.mobile || ''})`;
                    }}
                    value={selectedVendor || null}
                    onChange={handleVendorChange}
                    isOptionEqualToValue={(option, value) => {
                      if (!option || !value) return false;
                      return (option._id || option.id) === (value._id || value.id);
                    }}
                    clearOnEscape
                    renderInput={(params) => (
                      <TextField {...params} label="Select Vendor *" placeholder="Search by name or mobile" size="small" required={!selectedVendor} />
                    )}
                    disabled={loading}
                    noOptionsText="No vendors found — add one in Vendors page"
                  />
                )}
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Vendor Address"
                  value={vendorAddress}
                  onChange={(e) => setVendorAddress(e.target.value)}
                  multiline
                  rows={2}
                  disabled={loading}
                  placeholder="Vendor address"
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Grid>
            </Grid>
            {selectedVendor && (
              <Box sx={{ mt: 2, p: 2, bgcolor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9' }}>
                <Grid container spacing={2}>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" sx={{ color: '#666' }}>Mobile</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedVendor.mobile}</Typography>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" sx={{ color: '#666' }}>GST</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedVendor.gstNumber || 'N/A'}</Typography>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" sx={{ color: '#666' }}>Email</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedVendor.email || 'N/A'}</Typography>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <Typography variant="caption" sx={{ color: '#666' }}>Total Challans</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{selectedVendor.totalChallans}</Typography>
                  </Grid>
                </Grid>
              </Box>
            )}
          </Box>
        </Card>

        {/* Add Items */}
        <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
          <Box sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a' }}>
                Add Items
              </Typography>
              <Button
                size="small"
                variant="text"
                startIcon={<InventoryIcon />}
                onClick={() => navigate('/products')}
                sx={{ textTransform: 'none', color: '#1565c0', fontWeight: 600 }}
              >
                Manage Products
              </Button>
            </Box>
            <Divider sx={{ mb: 2.5 }} />

            {/* Item Input Row */}
            <Grid container spacing={2} alignItems="flex-start" sx={{ mb: 2 }}>
              {/* Product Searchable Dropdown */}
              <Grid item xs={12} sm={6} md={3}>
                <Autocomplete
                  options={products}
                  getOptionLabel={(option) => typeof option === 'string' ? option : (option?.productName || '')}
                  value={selectedProduct || null}
                  inputValue={currentItem.productName || ''}
                  onChange={handleProductSelect}
                  onInputChange={(e, val, reason) => {
                    if (reason === 'clear') {
                      setSelectedProduct(null);
                      setCurrentItem(prev => ({ ...prev, productName: '', category: '', rate: '' }));
                    } else if (reason === 'input' || reason === 'reset') {
                      setCurrentItem(prev => ({ ...prev, productName: val || '' }));
                    }
                  }}
                  disabled={loading}
                  freeSolo
                  renderOption={(props, option) => (
                    <Box component="li" {...props}>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {option.productName}
                        </Typography>
                        {option.category && (
                          <Typography variant="caption" sx={{ color: '#999' }}>
                            {getCategoryName(option.category)}
                            {option.defaultRate > 0 ? ` · ₹${option.defaultRate}` : ''}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  )}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Product *"
                      placeholder="Search or type product name"
                      size="small"
                      sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                    />
                  )}
                  noOptionsText={
                    <Box>
                      <Typography variant="body2" sx={{ color: '#666' }}>No products found</Typography>
                      <Button
                        size="small"
                        onClick={() => navigate('/products')}
                        sx={{ textTransform: 'none', p: 0, mt: 0.5, color: '#1565c0' }}
                      >
                        + Add products first
                      </Button>
                    </Box>
                  }
                />
              </Grid>

              {/* Category */}
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small" disabled={loading}>
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={currentItem.category}
                    onChange={(e) => setCurrentItem({ ...currentItem, category: e.target.value })}
                    label="Category"
                    sx={{ borderRadius: '8px' }}
                  >
                    <MenuItem value="">— None —</MenuItem>
                    {categories.map(cat => (
                      <MenuItem key={cat.id || cat._id} value={cat.name}>{cat.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Quantity */}
              <Grid item xs={6} sm={3} md={1.5}>
                <TextField
                  fullWidth
                  label="Qty *"
                  type="number"
                  value={currentItem.quantity}
                  onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value })}
                  size="small"
                  disabled={loading}
                  inputProps={{ min: 1 }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Grid>

              {/* Packaging Type */}
              <Grid item xs={6} sm={3} md={1.5}>
                <FormControl fullWidth size="small" disabled={loading}>
                  <InputLabel>Type</InputLabel>
                  <Select
                    value={currentItem.packagingType}
                    onChange={(e) => setCurrentItem({ ...currentItem, packagingType: e.target.value })}
                    label="Type"
                    sx={{ borderRadius: '8px' }}
                  >
                    {categories.length > 0 ? (
                      categories.map(cat => (
                        <MenuItem key={cat.id || cat._id} value={cat.name}>{cat.name}</MenuItem>
                      ))
                    ) : (
                      <MenuItem value="Piece">Piece</MenuItem>
                    )}
                  </Select>
                </FormControl>
              </Grid>

              {/* Rate */}
              <Grid item xs={6} sm={3} md={1.5}>
                <TextField
                  fullWidth
                  label="Rate (₹) *"
                  type="number"
                  value={currentItem.rate}
                  onChange={(e) => setCurrentItem({ ...currentItem, rate: e.target.value })}
                  size="small"
                  disabled={loading}
                  inputProps={{ min: 0, step: '0.01' }}
                  sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                />
              </Grid>

              {/* Add Button */}
              <Grid item xs={6} sm={3} md={2.5}>
                <Button
                  fullWidth
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleAddItem}
                  disabled={loading}
                  sx={{
                    background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                    textTransform: 'none',
                    fontWeight: 600,
                    borderRadius: '8px',
                    height: '40px',
                  }}
                >
                  Add Item
                </Button>
              </Grid>
            </Grid>

            {/* Hint when no products */}
            {products.length === 0 && (
              <Alert severity="info" sx={{ mb: 2, borderRadius: '8px' }}>
                No products found. You can still type a product name manually, or{' '}
                <Button
                  size="small"
                  onClick={() => navigate('/products')}
                  sx={{ textTransform: 'none', p: 0, fontWeight: 700, color: '#1565c0', minWidth: 0 }}
                >
                  add products
                </Button>{' '}
                first for quick selection next time.
              </Alert>
            )}

            {/* Items Table */}
            {items.length > 0 && (
              <Box sx={{ mt: 2 }}>
                <TableContainer component={Paper} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                        <TableCell sx={{ fontWeight: 700 }}>#</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Product</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>Qty</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>Rate</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>Amount</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>Remove</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {items.map((item, idx) => {
                        const catName = getCategoryDisplayName(item.category, categories);
                        const amount = parseFloat(item.quantity) * parseFloat(item.rate);
                        return (
                          <TableRow key={item.id} sx={{ '&:hover': { backgroundColor: '#f8f9fa' } }}>
                            <TableCell sx={{ color: '#999', fontSize: '0.8rem' }}>{idx + 1}</TableCell>
                            <TableCell sx={{ fontWeight: 600 }}>{item.productName}</TableCell>
                            <TableCell>
                              {catName ? (
                                <Chip label={catName} size="small" sx={{ backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 600 }} />
                              ) : (
                                <Typography variant="body2" sx={{ color: '#bbb' }}>—</Typography>
                              )}
                            </TableCell>
                            <TableCell align="right">{item.quantity}</TableCell>
                            <TableCell sx={{ textTransform: 'capitalize' }}>{item.packagingType}</TableCell>
                            <TableCell align="right">₹{parseFloat(item.rate).toFixed(2)}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600, color: '#1565c0' }}>
                              ₹{amount.toFixed(2)}
                            </TableCell>
                            <TableCell align="center">
                              <IconButton
                                size="small"
                                onClick={() => handleRemoveItem(item.id)}
                                disabled={loading}
                                sx={{ color: '#d32f2f', '&:hover': { backgroundColor: '#ffebee' } }}
                              >
                                <DeleteIcon fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      <TableRow sx={{ backgroundColor: '#f0f7ff' }}>
                        <TableCell colSpan={6} align="right" sx={{ fontWeight: 700, color: '#1565c0' }}>
                          Total Amount:
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700, color: '#1565c0', fontSize: '1.05rem' }}>
                          ₹{totalAmount.toFixed(2)}
                        </TableCell>
                        <TableCell />
                      </TableRow>
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}

            {items.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 3, color: '#bbb' }}>
                <Typography variant="body2">No items added yet. Select a product and click "Add Item".</Typography>
              </Box>
            )}
          </Box>
        </Card>

        {/* Notes */}
        <Card sx={{ border: '1px solid #e0e0e0', mb: 3 }}>
          <Box sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 2 }}>
              Additional Notes
            </Typography>
            <Divider sx={{ mb: 2.5 }} />
            <TextField
              fullWidth
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              multiline
              rows={3}
              disabled={loading}
              placeholder="Add any additional notes or remarks"
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
            />
          </Box>
        </Card>

        {/* Actions */}
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
          <Button
            variant="outlined"
            startIcon={<CancelIcon />}
            onClick={() => navigate('/challans')}
            disabled={loading}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            startIcon={loading ? <CircularProgress size={18} sx={{ color: 'white' }} /> : <SaveIcon />}
            type="submit"
            disabled={loading}
            sx={{
              background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
            }}
          >
            {loading ? 'Creating...' : 'Create Challan'}
          </Button>
        </Box>
      </form>
    </Box>
  );
}

export default CreateChallan;
