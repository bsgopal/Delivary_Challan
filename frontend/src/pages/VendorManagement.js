import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Box,
  Typography,
  AppBar,
  Toolbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AddIcon from '@mui/icons-material/Add';
import api from '../utils/api';

function VendorManagement({ user, onLogout }) {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [formData, setFormData] = useState({
    vendorName: '',
    mobile: '',
    gstNumber: '',
    address: '',
    email: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await api.get(`/vendors`);
      setVendors(response.data.vendors);
    } catch (err) {
      console.error('Error fetching vendors:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (vendor = null) => {
    if (vendor) {
      setEditingVendor(vendor);
      setFormData({
        vendorName: vendor.vendorName,
        mobile: vendor.mobile,
        gstNumber: vendor.gstNumber,
        address: vendor.address,
        email: vendor.email
      });
    } else {
      setEditingVendor(null);
      setFormData({
        vendorName: '',
        mobile: '',
        gstNumber: '',
        address: '',
        email: ''
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingVendor(null);
  };

  const handleSaveVendor = async () => {
    try {
      if (editingVendor) {
        await api.put(`/vendors/${editingVendor.id}`, formData);
      } else {
        await api.post(`/vendors`, formData);
      }
      fetchVendors();
      handleCloseDialog();
    } catch (err) {
      console.error('Error saving vendor:', err);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/vendors/${deleteConfirm}`);
      setVendors(vendors.filter(v => v.id !== deleteConfirm));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Error deleting vendor:', err);
    }
  };

  const handleViewVendor = async (vendorId) => {
    try {
      const response = await api.get(`/vendors/${vendorId}`);
      setSelectedVendor(response.data.vendor);
    } catch (err) {
      console.error('Error fetching vendor details:', err);
    }
  };

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Vendor Management
          </Typography>
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ mb: 3, display: 'flex', gap: 2 }}>
          <Button
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Add New Vendor
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate('/')}
          >
            Back to Dashboard
          </Button>
        </Box>

        {vendors.length === 0 ? (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Typography>No vendors found. Create one to get started.</Typography>
          </Paper>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell>Vendor Name</TableCell>
                  <TableCell>Mobile</TableCell>
                  <TableCell>GST Number</TableCell>
                  <TableCell align="right">Total Challans</TableCell>
                  <TableCell align="right">Pending</TableCell>
                  <TableCell align="right">Delivered</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {vendors.map((vendor) => (
                  <TableRow key={vendor.id}>
                    <TableCell>{vendor.vendorName}</TableCell>
                    <TableCell>{vendor.mobile}</TableCell>
                    <TableCell>{vendor.gstNumber}</TableCell>
                    <TableCell align="right">{vendor.totalChallans}</TableCell>
                    <TableCell align="right">
                      <Box sx={{ color: '#ff9800', fontWeight: 'bold' }}>
                        {vendor.pendingDeliveries}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Box sx={{ color: '#4caf50', fontWeight: 'bold' }}>
                        {vendor.deliveredOrders}
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <IconButton
                        size="small"
                        onClick={() => handleViewVendor(vendor.id)}
                        title="View"
                      >
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => handleOpenDialog(vendor)}
                        title="Edit"
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => setDeleteConfirm(vendor.id)}
                        title="Delete"
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Container>

      {/* Add/Edit Dialog */}
      <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingVendor ? 'Edit Vendor' : 'Add New Vendor'}
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            fullWidth
            label="Vendor Name"
            value={formData.vendorName}
            onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="Mobile Number"
            value={formData.mobile}
            onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            label="GST Number"
            value={formData.gstNumber}
            onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            margin="normal"
            multiline
            rows={3}
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveVendor} color="primary" variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          Are you sure you want to delete this vendor?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirm(null)}>Cancel</Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Vendor Details Dialog */}
      <Dialog open={!!selectedVendor} onClose={() => setSelectedVendor(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Vendor Details</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          {selectedVendor && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {selectedVendor.vendorName}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Mobile: {selectedVendor.mobile}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        GST: {selectedVendor.gstNumber}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Address: {selectedVendor.address}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={6}>
                  <Card>
                    <CardContent>
                      <Typography color="textSecondary" gutterBottom>
                        Total Challans
                      </Typography>
                      <Typography variant="h5" sx={{ color: '#1976d2' }}>
                        {selectedVendor.totalChallans}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={6}>
                  <Card>
                    <CardContent>
                      <Typography color="textSecondary" gutterBottom>
                        Total Quantity
                      </Typography>
                      <Typography variant="h5" sx={{ color: '#4caf50' }}>
                        {selectedVendor.totalQuantity}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedVendor(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default VendorManagement;
