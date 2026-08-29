import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Button, Box, Typography, CircularProgress, IconButton, Dialog,
  DialogTitle, DialogContent, DialogActions, Chip, Card, TextField,
  InputAdornment, Grid, Checkbox, Tooltip
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import RefreshIcon from '@mui/icons-material/Refresh';
import WarningIcon from '@mui/icons-material/Warning';
import DownloadIcon from '@mui/icons-material/Download';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import DescriptionIcon from '@mui/icons-material/Description';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import api from '../utils/api';
import { getCategoryDisplayName } from '../utils/categoryHelper';
import { buildChallansPDFHTML, exportPDFDocument } from '../utils/pdfHelper';

function ChallanList({ user }) {
  const [challans, setChallans] = useState([]);
  const [filteredChallans, setFilteredChallans] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [overdueCount, setOverdueCount] = useState(0);
  const navigate = useNavigate();

  const [company, setCompany] = useState({});

  useEffect(() => {
    fetchChallans();
    fetchOverdueCount();
    fetchCategories();
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    try {
      const res = await api.get('/settings');
      if (res.data.success && res.data.settings?.companyInfo) {
        setCompany(res.data.settings.companyInfo);
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/packaging-categories');
      if (res.data.success) setCategories(res.data.categories || []);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const response = await api.get('/challans');
      setChallans(response.data.challans || []);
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

  useEffect(() => {
    let filtered = challans;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c =>
        c.challanNumber.toLowerCase().includes(term) ||
        (c.vendorName || '').toLowerCase().includes(term) ||
        (c.vendorMobile || '').includes(term)
      );
    }
    setFilteredChallans(filtered);
  }, [challans, searchTerm]);

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      setSelectedIds(filteredChallans.map(c => c.id || c._id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/challans/${deleteConfirm}`);
      setChallans(challans.filter(c => (c.id || c._id) !== deleteConfirm));
      setSelectedIds(selectedIds.filter(id => id !== deleteConfirm));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Error deleting challan:', err);
    }
  };

  // Export CSV
  const handleExportCSV = (targetChallans) => {
    const listToExport = targetChallans || (selectedIds.length > 0
      ? filteredChallans.filter(c => selectedIds.includes(c.id || c._id))
      : filteredChallans);

    if (listToExport.length === 0) return;

    let rows = [];
    rows.push([
      'Challan #', 'Vendor Name', 'Vendor Mobile', 'GST Number', 'Created Date',
      'Item Name', 'Category', 'Quantity', 'Packaging Type', 'Rate (₹)', 'Amount (₹)', 'Status', 'Return Status'
    ]);

    listToExport.forEach(c => {
      const createdStr = c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '';

      if (c.items && c.items.length > 0) {
        c.items.forEach(i => {
          const catName = getCategoryDisplayName(i.category, categories);
          const pkgName = getCategoryDisplayName(i.packagingType, categories) || i.packagingType || 'Piece';
          rows.push([
            c.challanNumber, c.vendorName || '', c.vendorMobile || '', c.gstNumber || 'N/A',
            createdStr, i.productName || '—', catName || '—',
            i.quantity || 0, pkgName,
            (i.rate || 0).toFixed(2), (i.amount || (i.quantity * i.rate) || 0).toFixed(2),
            c.status, c.returnStatus || 'not_returned'
          ]);
        });
      } else {
        rows.push([
          c.challanNumber, c.vendorName || '', c.vendorMobile || '', c.gstNumber || 'N/A',
          createdStr, '—', '—', c.totalQuantity || 0, 'Piece', '—',
          (c.totalAmount || 0).toFixed(2), c.status, c.returnStatus || 'not_returned'
        ]);
      }
    });

    const csvContent = rows.map(r => r.map(v => `"${v != null ? String(v).replace(/"/g, '""') : ''}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = listToExport.length === 1
      ? `challan-${listToExport[0].challanNumber}.csv`
      : `delivery-challans-export-${new Date().toISOString().slice(0, 10)}.csv`;
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export PDF
  const handleExportPDF = (targetChallans) => {
    const listToExport = targetChallans || (selectedIds.length > 0
      ? filteredChallans.filter(c => selectedIds.includes(c.id || c._id))
      : filteredChallans);

    if (listToExport.length === 0) return;
    const htmlContent = buildChallansPDFHTML(listToExport, company, categories);
    exportPDFDocument(htmlContent);
  };

  const getStatusChip = (status) => {
    if (status === 'closed') return <Chip label="Closed" size="small" sx={{ bg: '#eaedd9', color: '#565959', fontWeight: 700, fontSize: '0.7rem' }} />;
    return <Chip label="Active" size="small" sx={{ bg: '#f2f9fa', color: '#007185', fontWeight: 700, fontSize: '0.7rem' }} />;
  };

  const getReturnStatusChip = (status) => {
    switch (status) {
      case 'fully_returned':
        return <Chip label="Fully Returned" size="small" sx={{ bg: '#f2f8f2', color: '#007600', fontWeight: 700, fontSize: '0.7rem' }} />;
      case 'partially_returned':
        return <Chip label="Partially Returned" size="small" sx={{ bg: '#fff4e5', color: '#b12704', fontWeight: 700, fontSize: '0.7rem' }} />;
      default:
        return <Chip label="Not Returned" size="small" sx={{ bg: '#fdf0f0', color: '#c40000', fontWeight: 700, fontSize: '0.7rem' }} />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <CircularProgress size={32} />
      </Box>
    );
  }

  const activeChallansCount = challans.filter(c => c.status === 'active').length;
  const totalValueSum = challans.reduce((sum, c) => sum + (c.totalAmount || 0), 0);

  return (
    <Box sx={{ pb: 2 }}>
      {/* Compact Renic Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: '#0f1111' }}>
            Delivery Challans
          </Typography>
          <Typography variant="caption" sx={{ color: '#565959' }}>
            Renic Garments ERP • Dense operations table & batch document exporter
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="secondary"
          startIcon={<AddIcon />}
          onClick={() => navigate('/create-challan')}
          sx={{ fontWeight: 700 }}
        >
          Create Delivery Challan
        </Button>
      </Box>

      {/* Metrics Bar */}
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid item xs={6} sm={3}>
          <Card sx={{ p: 1.2, borderLeft: '4px solid #007185' }}>
            <Typography variant="caption" sx={{ color: '#565959', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem' }}>
              Total Challans
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f1111', mt: 0.2 }}>
              {challans.length}
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ p: 1.2, borderLeft: '4px solid #007600' }}>
            <Typography variant="caption" sx={{ color: '#565959', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem' }}>
              Active Challans
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#007600', mt: 0.2 }}>
              {activeChallansCount}
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ p: 1.2, borderLeft: '4px solid #c40000' }}>
            <Typography variant="caption" sx={{ color: '#565959', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem' }}>
              Overdue Items
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#c40000', mt: 0.2 }}>
              {overdueCount}
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card sx={{ p: 1.2, borderLeft: '4px solid #131921' }}>
            <Typography variant="caption" sx={{ color: '#565959', fontWeight: 700, textTransform: 'uppercase', fontSize: '0.68rem' }}>
              Total Valuation
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f1111', mt: 0.2 }}>
              ₹{totalValueSum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {/* Selected Export Amber Toolbar */}
      {selectedIds.length > 0 && (
        <Card sx={{ mb: 1.5, p: 1.2, backgroundColor: '#fff8e7', border: '1px solid #f0c14b' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 800, color: '#111111' }}>
              ✓ {selectedIds.length} Challan{selectedIds.length > 1 ? 's' : ''} Selected
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="contained"
                color="secondary"
                startIcon={<FileDownloadIcon />}
                onClick={() => handleExportCSV()}
                size="small"
              >
                Export Selected (CSV)
              </Button>
              <Button
                variant="contained"
                sx={{ backgroundColor: '#c40000', color: '#fff', '&:hover': { backgroundColor: '#a00000' } }}
                startIcon={<PictureAsPdfIcon />}
                onClick={() => handleExportPDF()}
                size="small"
              >
                Export Selected (PDF)
              </Button>
              <Button
                variant="outlined"
                onClick={() => setSelectedIds([])}
                size="small"
                sx={{ color: '#565959', borderColor: '#d5d9d9' }}
              >
                Deselect All
              </Button>
            </Box>
          </Box>
        </Card>
      )}

      {/* Action Toolbar */}
      <Card sx={{ mb: 1.5, p: 1.5 }}>
        <Grid container spacing={1.5} alignItems="center" justifyContent="space-between">
          <Grid item xs={12} md={5}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search by Challan #, Vendor, or Mobile..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: '#565959' }} />
                  </InputAdornment>
                ),
              }}
              sx={{ '& .MuiOutlinedInput-root': { height: '32px' } }}
            />
          </Grid>

          <Grid item xs={12} md={7} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
            <Button
              variant="outlined"
              color="primary"
              startIcon={<PictureAsPdfIcon />}
              onClick={() => handleExportPDF(filteredChallans)}
              size="small"
            >
              Export All PDF
            </Button>

            <Button
              variant="outlined"
              color="primary"
              startIcon={<DownloadIcon />}
              onClick={() => handleExportCSV(filteredChallans)}
              size="small"
            >
              Export All CSV
            </Button>

            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => { fetchChallans(); fetchOverdueCount(); }}
              size="small"
              sx={{ color: '#565959', borderColor: '#d5d9d9' }}
            >
              Refresh
            </Button>
          </Grid>
        </Grid>
      </Card>

      {/* Amazon Compact Table */}
      <Card sx={{ border: '1px solid #d5d9d9', overflow: 'hidden' }}>
        <TableContainer>
          <Table size="small" sx={{ minWidth: 800 }}>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    color="primary"
                    indeterminate={selectedIds.length > 0 && selectedIds.length < filteredChallans.length}
                    checked={filteredChallans.length > 0 && selectedIds.length === filteredChallans.length}
                    onChange={handleSelectAll}
                  />
                </TableCell>
                <TableCell>Challan #</TableCell>
                <TableCell>Vendor Details</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Return Status</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredChallans.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 3, color: '#565959' }}>
                    No delivery challans found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredChallans.map((challan) => {
                  const id = challan.id || challan._id;
                  const isItemSelected = selectedIds.includes(id);

                  return (
                    <TableRow
                      key={id}
                      hover
                      selected={isItemSelected}
                      sx={{
                        backgroundColor: isItemSelected ? '#fff8e7' : 'inherit',
                        '&:hover': { backgroundColor: isItemSelected ? '#fff3d1' : '#f7f7f7' }
                      }}
                    >
                      <TableCell padding="checkbox">
                        <Checkbox
                          size="small"
                          color="primary"
                          checked={isItemSelected}
                          onChange={() => handleSelectRow(id)}
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 800, color: '#007185' }}>
                        {challan.challanNumber}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{challan.vendorName}</Typography>
                        <Typography variant="caption" sx={{ color: '#565959', fontSize: '0.72rem' }}>{challan.vendorMobile}</Typography>
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.8rem' }}>
                        {challan.createdAt ? new Date(challan.createdAt).toLocaleDateString('en-IN') : '—'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700 }}>
                        {challan.totalQuantity}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 800, color: '#007185' }}>
                        ₹{(challan.totalAmount || 0).toFixed(2)}
                      </TableCell>
                      <TableCell>{getStatusChip(challan.status)}</TableCell>
                      <TableCell>{getReturnStatusChip(challan.returnStatus)}</TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 0.2 }}>
                          <Tooltip title="View Details">
                            <IconButton size="small" onClick={() => navigate(`/challan/${id}`)} sx={{ color: '#007185' }}>
                              <VisibilityIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Export PDF (Particular)">
                            <IconButton size="small" onClick={() => handleExportPDF([challan])} sx={{ color: '#c40000' }}>
                              <PictureAsPdfIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Export CSV (Particular)">
                            <IconButton size="small" onClick={() => handleExportCSV([challan])} sx={{ color: '#007600' }}>
                              <DownloadIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title="Delete">
                            <IconButton size="small" onClick={() => setDeleteConfirm(id)} sx={{ color: '#c40000' }}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)}>
        <DialogTitle sx={{ fontWeight: 700 }}>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography variant="body2">Are you sure you want to delete this delivery challan? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions sx={{ p: 1.5, gap: 1 }}>
          <Button onClick={() => setDeleteConfirm(null)} variant="outlined" size="small">
            Cancel
          </Button>
          <Button onClick={handleDelete} variant="contained" color="error" size="small">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default ChallanList;
