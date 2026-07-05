import React, { useState, useEffect } from 'react';
import {
  Paper,
  TextField,
  Button,
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import api from '../utils/api';

function PackagingCategories({ user, onLogout }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    level: '',
    conversionFactor: '',
    parentCategory: '',
  });

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await api.get('/packaging-categories');
      setCategories(response.data.categories || []);
    } catch (err) {
      setError('Error loading categories');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (category = null) => {
    if (category) {
      setEditingId(category.id);
      setFormData({
        name: category.name,
        description: category.description,
        level: category.level,
        conversionFactor: category.conversionFactor,
        parentCategory: category.parentCategory || '',
      });
    } else {
      setEditingId(null);
      setFormData({
        name: '',
        description: '',
        level: '',
        conversionFactor: '',
        parentCategory: '',
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingId(null);
  };

  const handleSaveCategory = async () => {
    try {
      setError('');
      setSuccess('');

      if (!formData.name || !formData.level || !formData.conversionFactor) {
        setError('Please fill all required fields');
        return;
      }

      if (editingId) {
        const response = await api.put(`/packaging-categories/${editingId}`, formData);
        if (response.data.success) {
          setSuccess('Category updated successfully!');
          fetchCategories();
          handleCloseDialog();
        }
      } else {
        const response = await api.post('/packaging-categories', formData);
        if (response.data.success) {
          setSuccess('Category created successfully!');
          fetchCategories();
          handleCloseDialog();
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error saving category');
      console.error(err);
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        setError('');
        const response = await api.delete(`/packaging-categories/${categoryId}`);
        if (response.data.success) {
          setSuccess('Category deleted successfully!');
          fetchCategories();
        }
      } catch (err) {
        setError(err.response?.data?.error || 'Error deleting category');
      }
    }
  };

  const getParentCategoryName = (parentId) => {
    const parent = categories.find(c => c.id === parentId);
    return parent ? parent.name : 'N/A';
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
      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: '8px' }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2, borderRadius: '8px' }}>{success}</Alert>}

      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a1a', mb: 0.5 }}>
            Packaging Categories
          </Typography>
          <Typography variant="body2" sx={{ color: '#666' }}>
            Manage garment categories used when creating challans
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
          sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
        >
          Add Category
        </Button>
      </Box>

      {/* Categories Table */}
      <Paper elevation={0} sx={{ border: '1px solid #e0e0e0', borderRadius: '12px', p: 3 }}>
        {categories.length === 0 ? (
          <Typography color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
            No categories found. Create one to get started!
          </Typography>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                  <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Description</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Level</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Conversion Factor</TableCell>
                  <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Parent Category</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Type</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.map((category) => (
                  <TableRow key={category.id} sx={{ '&:hover': { backgroundColor: '#f8f9fa' } }}>
                    <TableCell sx={{ fontWeight: 600 }}>{category.name}</TableCell>
                    <TableCell>{category.description}</TableCell>
                    <TableCell align="center">
                      <Chip label={`Level ${category.level}`} size="small" color="primary" variant="outlined" />
                    </TableCell>
                    <TableCell align="center" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {category.conversionFactor}x
                    </TableCell>
                    <TableCell>
                      {category.parentCategory ? getParentCategoryName(category.parentCategory) : '-'}
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        label={category.isBase ? 'Base' : 'Custom'}
                        size="small"
                        color={category.isBase ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(category)}
                        disabled={category.isBase}
                        sx={{ color: '#1565c0' }}
                      >
                        <EditIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleDeleteCategory(category.id)}
                        disabled={category.isBase}
                        sx={{ color: '#d32f2f' }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Info Card */}
      <Card sx={{ mt: 4, backgroundColor: '#e3f2fd', border: '1px solid #90caf9' }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
            📋 How to Use Packaging Categories
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            • <strong>Examples:</strong> Box, Bundle, Carton, Pack, etc.
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            • <strong>Level:</strong> Hierarchy level (1 = base unit like Piece, 2 = Pocket, 3 = Bulk)
          </Typography>
          <Typography variant="body2" sx={{ mb: 1 }}>
            • <strong>Conversion Factor:</strong> How many of the parent unit equals one of this unit
          </Typography>
          <Typography variant="body2">
            • <strong>Base Category:</strong> Cannot be edited or deleted (Piece is the base unit)
          </Typography>
        </CardContent>
      </Card>

        {/* Dialog for Add/Edit */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700 }}>
            {editingId ? 'Edit Category' : 'Add New Category'}
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            <TextField
              fullWidth
              label="Category Name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              margin="normal"
              placeholder="e.g., Box, Bundle, Carton"
            />

            <TextField
              fullWidth
              label="Description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              margin="normal"
              multiline
              rows={2}
              placeholder="Describe this category"
            />

            <TextField
              fullWidth
              label="Level"
              type="number"
              value={formData.level}
              onChange={(e) => setFormData({ ...formData, level: e.target.value })}
              margin="normal"
              inputProps={{ min: 1 }}
              helperText="1 = base level, 2 = next level, etc."
            />

            <TextField
              fullWidth
              label="Conversion Factor"
              type="number"
              value={formData.conversionFactor}
              onChange={(e) => setFormData({ ...formData, conversionFactor: e.target.value })}
              margin="normal"
              inputProps={{ min: 1 }}
              helperText="How many of parent category = 1 of this category"
            />

            <FormControl fullWidth margin="normal">
              <InputLabel>Parent Category</InputLabel>
              <Select
                value={formData.parentCategory}
                onChange={(e) => setFormData({ ...formData, parentCategory: e.target.value })}
                label="Parent Category"
              >
                <MenuItem value="">None (Base)</MenuItem>
                {categories
                  .filter(c => !editingId || c.id !== editingId)
                  .map(c => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.name} (Level {c.level})
                    </MenuItem>
                  ))}
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={handleCloseDialog} startIcon={<CancelIcon />} sx={{ textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveCategory}
              variant="contained"
              startIcon={<SaveIcon />}
              sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', textTransform: 'none', fontWeight: 600, borderRadius: '8px' }}
            >
              Save
            </Button>
          </DialogActions>
        </Dialog>
    </Box>
  );
}

export default PackagingCategories;
