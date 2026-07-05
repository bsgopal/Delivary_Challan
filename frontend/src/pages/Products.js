import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Button, Card, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Dialog,
  DialogTitle, DialogContent, DialogActions, TextField, Alert,
  CircularProgress, Chip, Grid, Divider, Paper, FormControl,
  InputLabel, Select, MenuItem, InputAdornment,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import SearchIcon from '@mui/icons-material/Search';
import InventoryIcon from '@mui/icons-material/Inventory';
import { useSnackbar } from '../context/SnackbarContext';
import api from '../utils/api';

function Products() {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const [formData, setFormData] = useState({
    productName: '',
    category: '',
    description: '',
    defaultRate: '',
  });
  const showSnackbar = useSnackbar();

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    const res = await api.get('/packaging-categories');
    if (res.data.success) setCategories(res.data.categories);
  };

  useEffect(() => {
    const lower = searchTerm.toLowerCase();
    setFilteredProducts(
      products.filter(p =>
        p.productName.toLowerCase().includes(lower) ||
        (p.description || '').toLowerCase().includes(lower)
      )
    );
  }, [products, searchTerm]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/products');
      setProducts(res.data.products || []);
    } catch (err) {
      showSnackbar('Error loading products', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (product = null) => {
    if (product) {
      setEditingId(product.id);
      setFormData({
        productName: product.productName,
        category: product.category || '',
        description: product.description || '',
        defaultRate: product.defaultRate || '',
      });
    } else {
      setEditingId(null);
      setFormData({ productName: '', category: '', description: '', defaultRate: '' });
    }
    setDialogError('');
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingId(null);
    setDialogError('');
  };

  const handleSave = async () => {
    if (!formData.productName.trim()) {
      setDialogError('Product name is required');
      return;
    }
    setSaving(true);
    setDialogError('');
    try {
      if (editingId) {
        const res = await api.put(`/products/${editingId}`, formData);
        if (res.data.success) {
          showSnackbar('Product updated successfully!', 'success');
          fetchProducts();
          handleCloseDialog();
        }
      } else {
        const res = await api.post('/products', formData);
        if (res.data.success) {
          showSnackbar('Product added successfully!', 'success');
          fetchProducts();
          handleCloseDialog();
        }
      }
    } catch (err) {
      setDialogError(err.response?.data?.error || 'Error saving product');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/products/${deleteConfirm}`);
      showSnackbar('Product deleted', 'success');
      setDeleteConfirm(null);
      fetchProducts();
    } catch (err) {
      showSnackbar(err.response?.data?.error || 'Error deleting product', 'error');
      setDeleteConfirm(null);
    }
  };

  const getCategoryName = (catId) => {
    const cat = categories.find(c => c.id === catId);
    return cat ? cat.name : catId || '—';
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
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>
            Products
          </Typography>
          <Typography variant="body2" sx={{ color: '#666' }}>
            Manage your garment products — these appear as a dropdown when creating challans
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{
            background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: '8px',
          }}
        >
          Add Product
        </Button>
      </Box>


      {/* Search */}
      <Card sx={{ border: '1px solid #e0e0e0', mb: 3, p: 2 }}>
        <TextField
          fullWidth
          placeholder="Search products by name or description..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#999' }} />
              </InputAdornment>
            ),
          }}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px', backgroundColor: '#f8f9fa' } }}
        />
      </Card>

      {/* Products Table */}
      {filteredProducts.length === 0 ? (
        <Card sx={{ border: '1px solid #e0e0e0', p: 6, textAlign: 'center' }}>
          <InventoryIcon sx={{ fontSize: 56, color: '#e0e0e0', mb: 2 }} />
          <Typography variant="h6" sx={{ color: '#999', mb: 1 }}>
            {searchTerm ? 'No products match your search' : 'No products yet'}
          </Typography>
          <Typography variant="body2" sx={{ color: '#bbb', mb: 3 }}>
            {searchTerm ? 'Try a different search term' : 'Add products like "Shirt", "Women\'s Night Wear", "Kids Wear" etc.'}
          </Typography>
          {!searchTerm && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
              sx={{
                background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '8px',
              }}
            >
              Add First Product
            </Button>
          )}
        </Card>
      ) : (
        <Paper elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: '12px', overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                  <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Product Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Description</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Default Rate (₹)</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredProducts.map((product) => (
                  <TableRow
                    key={product.id}
                    sx={{ '&:hover': { backgroundColor: '#f8f9fa' }, borderBottom: '1px solid #f0f0f0' }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <InventoryIcon sx={{ fontSize: 18, color: '#1565c0' }} />
                        <Typography variant="body2" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                          {product.productName}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {product.category ? (
                        <Chip
                          label={getCategoryName(product.category)}
                          size="small"
                          sx={{ backgroundColor: '#e3f2fd', color: '#1565c0', fontWeight: 600 }}
                        />
                      ) : (
                        <Typography variant="body2" sx={{ color: '#bbb' }}>—</Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" sx={{ color: '#666' }}>
                        {product.description || '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Typography variant="body2" sx={{ fontWeight: 600, color: product.defaultRate > 0 ? '#2e7d32' : '#bbb' }}>
                        {product.defaultRate > 0 ? `₹${product.defaultRate}` : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(product)}
                        sx={{ color: '#1565c0', mr: 0.5 }}
                        title="Edit"
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => setDeleteConfirm(product.id)}
                        sx={{ color: '#d32f2f' }}
                        title="Delete"
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}

      {/* Stats */}
      {products.length > 0 && (
        <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
          <Typography variant="caption" sx={{ color: '#999' }}>
            Total: <strong>{products.length}</strong> products
          </Typography>
          {searchTerm && (
            <Typography variant="caption" sx={{ color: '#999' }}>
              Showing: <strong>{filteredProducts.length}</strong> results
            </Typography>
          )}
        </Box>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#1a1a1a', pb: 1 }}>
          {editingId ? 'Edit Product' : 'Add New Product'}
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 3 }}>
          {dialogError && <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>{dialogError}</Alert>}

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Product Name *"
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                placeholder="e.g., Shirt, Women's Night Wear, Kids Wear"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel>Category (optional)</InputLabel>
                <Select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  label="Category (optional)"
                  sx={{ borderRadius: '8px' }}
                >
                  <MenuItem value="">— None —</MenuItem>
                  {categories.map(cat => (
                    <MenuItem key={cat.id} value={cat.id}>{cat.name}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Default Rate (₹)"
                type="number"
                value={formData.defaultRate}
                onChange={(e) => setFormData({ ...formData, defaultRate: e.target.value })}
                placeholder="0"
                inputProps={{ min: 0, step: '0.01' }}
                helperText="Auto-fills rate when selected in challan"
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Description (optional)"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of this product"
                multiline
                rows={2}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, gap: 1 }}>
          <Button
            onClick={handleCloseDialog}
            variant="outlined"
            startIcon={<CancelIcon />}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            variant="contained"
            startIcon={saving ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <SaveIcon />}
            disabled={saving}
            sx={{
              background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
            }}
          >
            {saving ? 'Saving...' : editingId ? 'Update' : 'Add Product'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirm */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Delete Product</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this product? This cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button onClick={() => setDeleteConfirm(null)} variant="outlined" sx={{ textTransform: 'none', borderRadius: '8px' }}>
            Cancel
          </Button>
          <Button onClick={handleDelete} variant="contained" color="error" sx={{ textTransform: 'none', borderRadius: '8px' }}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default Products;
