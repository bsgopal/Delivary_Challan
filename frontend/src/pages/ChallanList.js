import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Box,
  Typography,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Card,
  TextField,
  InputAdornment,
  Grid,
  Alert,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PrintIcon from '@mui/icons-material/Print';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import WarningIcon from '@mui/icons-material/Warning';
import api from '../utils/api';

function ChallanList({ user, onLogout }) {
  const [challans, setChallans] = useState([]);
  const [filteredChallans, setFilteredChallans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [overdueCount, setOverdueCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetchChallans();
    fetchOverdueCount();
  }, []);

  useEffect(() => {
    filterChallans();
  }, [challans, searchTerm, statusFilter]);

  const fetchChallans = async () => {
    try {
      const response = await api.get('/challans');
      setChallans(response.data.challans);
    } catch (err) {
      console.error('Error fetching challans:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOverdueCount = async () => {
    try {
      const response = await api.get('/challans/overdue/list');
      if (response.data.success) {
        setOverdueCount(response.data.overdueChallans?.length || 0);
      }
    } catch (err) {
      console.error('Error fetching overdue count:', err);
    }
  };

  const filterChallans = () => {
    let filtered = challans;

    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.challanNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.vendorName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(c => c.status === statusFilter);
    }

    setFilteredChallans(filtered);
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/challans/${deleteConfirm}`);
      setChallans(challans.filter(c => c.id !== deleteConfirm));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Error deleting challan:', err);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return { bg: '#c8e6c9', color: '#2e7d32' };
      case 'pending':
        return { bg: '#fff9c4', color: '#f57f17' };
      case 'delivered':
        return { bg: '#b3e5fc', color: '#01579b' };
      case 'closed':
        return { bg: '#e0e0e0', color: '#424242' };
      default:
        return { bg: '#e0e0e0', color: '#424242' };
    }
  };

  const getReturnStatusColor = (status) => {
    switch (status) {
      case 'fully_returned':
        return { bg: '#c8e6c9', color: '#2e7d32' };
      case 'partially_returned':
        return { bg: '#fff9c4', color: '#f57f17' };
      case 'not_returned':
        return { bg: '#ffcdd2', color: '#c62828' };
      default:
        return { bg: '#e0e0e0', color: '#999' };
    }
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
      {/* Page Header */}
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: '#1a1a1a',
            mb: 0.5,
          }}
        >
          Delivery Challans
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: '#666',
          }}
        >
          Manage and track all your delivery challans
        </Typography>
      </Box>

      {/* Overdue Alert */}
      {overdueCount > 0 && (
        <Alert severity="warning" sx={{ mb: 3, borderRadius: '8px', display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningIcon />
          <Box>
            <strong>{overdueCount} challan(s) are overdue!</strong> Click here to manage returns.
            <Button
              size="small"
              variant="text"
              onClick={() => navigate('/challan-returns')}
              sx={{ ml: 1, textTransform: 'none', fontWeight: 600 }}
            >
              View Details
            </Button>
          </Box>
        </Alert>
      )}

      {/* Action Bar */}
      <Card sx={{ border: '1px solid #e0e0e0', mb: 3, p: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              placeholder="Search by challan #, vendor..."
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
                '& .MuiOutlinedInput-root': {
                  borderRadius: '8px',
                  backgroundColor: '#f8f9fa',
                },
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6} sx={{ display: 'flex', gap: 1, justifyContent: { xs: 'flex-start', sm: 'flex-end' } }}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => {
                fetchChallans();
                fetchOverdueCount();
              }}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '8px',
              }}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/create-challan')}
              sx={{
                background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                textTransform: 'none',
                fontWeight: 600,
                borderRadius: '8px',
              }}
            >
              New Challan
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Status Filter Chips */}
      <Box sx={{ mb: 3, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Chip
          label="All"
          onClick={() => setStatusFilter('all')}
          variant={statusFilter === 'all' ? 'filled' : 'outlined'}
          sx={{
            backgroundColor: statusFilter === 'all' ? '#1565c0' : 'transparent',
            color: statusFilter === 'all' ? 'white' : '#1565c0',
            borderColor: '#1565c0',
            fontWeight: 600,
          }}
        />
        <Chip
          label="Pending"
          onClick={() => setStatusFilter('pending')}
          variant={statusFilter === 'pending' ? 'filled' : 'outlined'}
          sx={{
            backgroundColor: statusFilter === 'pending' ? '#f57f17' : 'transparent',
            color: statusFilter === 'pending' ? 'white' : '#f57f17',
            borderColor: '#f57f17',
            fontWeight: 600,
          }}
        />
        <Chip
          label="Delivered"
          onClick={() => setStatusFilter('delivered')}
          variant={statusFilter === 'delivered' ? 'filled' : 'outlined'}
          sx={{
            backgroundColor: statusFilter === 'delivered' ? '#01579b' : 'transparent',
            color: statusFilter === 'delivered' ? 'white' : '#01579b',
            borderColor: '#01579b',
            fontWeight: 600,
          }}
        />
        <Chip
          label="Completed"
          onClick={() => setStatusFilter('completed')}
          variant={statusFilter === 'completed' ? 'filled' : 'outlined'}
          sx={{
            backgroundColor: statusFilter === 'completed' ? '#2e7d32' : 'transparent',
            color: statusFilter === 'completed' ? 'white' : '#2e7d32',
            borderColor: '#2e7d32',
            fontWeight: 600,
          }}
        />
      </Box>

      {/* Challans Table */}
      {filteredChallans.length === 0 ? (
        <Card sx={{ border: '1px solid #e0e0e0', p: 4, textAlign: 'center' }}>
          <Typography variant="h6" sx={{ color: '#999', mb: 1 }}>
            No challans found
          </Typography>
          <Typography variant="body2" sx={{ color: '#bbb', mb: 2 }}>
            {searchTerm || statusFilter !== 'all' ? 'Try adjusting your filters' : 'Create a new challan to get started'}
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/create-challan')}
            sx={{
              background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
            }}
          >
            Create Challan
          </Button>
        </Card>
      ) : (
        <TableContainer component={Card} sx={{ border: '1px solid #e0e0e0', borderRadius: '8px' }}>
          <Table>
            <TableHead>
              <TableRow sx={{ backgroundColor: '#f8f9fa' }}>
                <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Challan #</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Date</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Vendor</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Amount</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 700, color: '#1a1a1a' }}>Return Status</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700, color: '#1a1a1a' }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredChallans.map((challan) => {
                const statusColor = getStatusColor(challan.status);
                const returnStatusColor = getReturnStatusColor(challan.returnStatus);
                return (
                  <TableRow
                    key={challan.id}
                    onClick={() => navigate(`/challan/${challan.id}`)}
                    sx={{
                      cursor: 'pointer',
                      '&:hover': {
                        backgroundColor: '#f8f9fa',
                      },
                      borderBottom: '1px solid #e0e0e0',
                    }}
                  >
                    <TableCell sx={{ fontWeight: 600, color: '#1565c0' }}>
                      {challan.challanNumber}
                    </TableCell>
                    <TableCell>{new Date(challan.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell>{challan.vendorName}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      ₹{challan.totalAmount.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={challan.status}
                        size="small"
                        sx={{
                          backgroundColor: statusColor.bg,
                          color: statusColor.color,
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={challan.returnStatus ? challan.returnStatus.replace(/_/g, ' ') : 'Not Tracked'}
                        size="small"
                        sx={{
                          backgroundColor: returnStatusColor.bg,
                          color: returnStatusColor.color,
                          fontWeight: 600,
                          textTransform: 'capitalize',
                        }}
                      />
                    </TableCell>
                    <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/challan/${challan.id}`)}
                        title="View Details"
                        sx={{
                          color: '#1565c0',
                          '&:hover': {
                            backgroundColor: '#e3f2fd',
                          },
                        }}
                      >
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => navigate(`/challan-print/${challan.id}`)}
                        title="Print"
                        sx={{
                          color: '#f57c00',
                          '&:hover': {
                            backgroundColor: '#fff3e0',
                          },
                        }}
                      >
                        <PrintIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        onClick={() => setDeleteConfirm(challan.id)}
                        title="Delete"
                        sx={{
                          color: '#d32f2f',
                          '&:hover': {
                            backgroundColor: '#ffebee',
                          },
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, color: '#1a1a1a' }}>
          Delete Challan
        </DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <Typography>
            Are you sure you want to delete this challan? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            onClick={() => setDeleteConfirm(null)}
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
            onClick={handleDelete}
            variant="contained"
            color="error"
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              borderRadius: '8px',
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ChallanList;
