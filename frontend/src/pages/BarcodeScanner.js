import React, { useState, useRef, useEffect } from 'react';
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
  Grid,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  LinearProgress,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import api from '../utils/api';

function BarcodeScanner({ user, onLogout }) {
  const [barcodes, setBarcodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scannedBarcode, setScannedBarcode] = useState('');
  const [currentBarcode, setCurrentBarcode] = useState(null);
  const [receivedQuantity, setReceivedQuantity] = useState('');
  const [packagingType, setPackagingType] = useState('piece');
  const [scanHistory, setScanHistory] = useState([]);
  const scanInputRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    fetchBarcodes();
    // Focus on scan input
    if (scanInputRef.current) {
      scanInputRef.current.focus();
    }
  }, []);

  const fetchBarcodes = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/barcodes');
      setBarcodes(response.data.barcodes || []);
    } catch (err) {
      setError('Error loading barcodes');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBarcodeSearch = async (e) => {
    e.preventDefault();
    
    if (!scannedBarcode.trim()) {
      setError('Please enter or scan a barcode');
      return;
    }

    try {
      setError('');
      setSuccess('');
      
      // Search for barcode
      const response = await api.get(`/barcodes/search/${scannedBarcode}`);
      
      if (response.data.results && response.data.results.length > 0) {
        const barcode = response.data.results[0];
        setCurrentBarcode(barcode);
        setPackagingType(barcode.packagingType);
        setReceivedQuantity('');
        setScannedBarcode('');
      } else {
        setError('Barcode not found');
        setCurrentBarcode(null);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error searching barcode');
      setCurrentBarcode(null);
    }
  };

  const handleReceiveItems = async () => {
    try {
      setError('');
      setSuccess('');

      if (!currentBarcode || !receivedQuantity) {
        setError('Please enter received quantity');
        return;
      }

      const response = await api.post(`/barcodes/${currentBarcode.id}/scan`, {
        receivedQuantity: parseInt(receivedQuantity),
        packagingType
      });

      if (response.data.success) {
        const updatedBarcode = response.data.barcode;
        
        // Add to scan history
        setScanHistory([
          {
            barcodeNumber: updatedBarcode.barcodeNumber,
            productName: updatedBarcode.productName,
            receivedQuantity: parseInt(receivedQuantity),
            packagingType,
            timestamp: new Date().toLocaleTimeString(),
            status: updatedBarcode.status
          },
          ...scanHistory
        ]);

        setSuccess(response.data.message);
        
        // Refresh barcodes
        fetchBarcodes();
        
        // Reset form
        setCurrentBarcode(null);
        setReceivedQuantity('');
        setPackagingType('piece');
        
        // Focus back on scan input
        setTimeout(() => {
          if (scanInputRef.current) {
            scanInputRef.current.focus();
          }
        }, 500);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error updating barcode');
      console.error(err);
    }
  };

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const getProgressPercentage = (barcode) => {
    return (barcode.receivedCount / barcode.totalPieces) * 100;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'received':
        return 'success';
      case 'partially_received':
        return 'warning';
      default:
        return 'default';
    }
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
          <QrCode2Icon sx={{ mr: 2 }} />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Barcode Scanner - Receive Items
          </Typography>
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Grid container spacing={3}>
          {/* Scanner Section */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Scan Barcode
              </Typography>

              <form onSubmit={handleBarcodeSearch}>
                <TextField
                  fullWidth
                  label="Scan or Enter Barcode"
                  value={scannedBarcode}
                  onChange={(e) => setScannedBarcode(e.target.value)}
                  inputRef={scanInputRef}
                  margin="normal"
                  placeholder="Scan barcode here..."
                  autoFocus
                />
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  onClick={handleBarcodeSearch}
                  sx={{ mt: 2 }}
                >
                  Search Barcode
                </Button>
              </form>

              {currentBarcode && (
                <Box sx={{ mt: 3, p: 2, bgcolor: '#f9f9f9', borderRadius: 1 }}>
                  <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                    {currentBarcode.productName}
                  </Typography>

                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Barcode:</strong> {currentBarcode.barcodeNumber}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Packaging Type:</strong> {currentBarcode.packagingType}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Total Pieces:</strong> {currentBarcode.totalPieces}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      <strong>Already Received:</strong> {currentBarcode.receivedCount} pieces
                    </Typography>

                    <LinearProgress
                      variant="determinate"
                      value={getProgressPercentage(currentBarcode)}
                      sx={{ mb: 2, height: 8, borderRadius: 1 }}
                    />
                    <Typography variant="body2" color="textSecondary">
                      {Math.round(getProgressPercentage(currentBarcode))}% Complete
                    </Typography>
                  </Box>

                  <FormControl fullWidth margin="normal">
                    <InputLabel>Packaging Type to Receive</InputLabel>
                    <Select
                      value={packagingType}
                      onChange={(e) => setPackagingType(e.target.value)}
                      label="Packaging Type to Receive"
                    >
                      <MenuItem value="piece">Piece</MenuItem>
                      <MenuItem value="pocket">Pocket</MenuItem>
                      <MenuItem value="bulk">Bulk</MenuItem>
                    </Select>
                  </FormControl>

                  <TextField
                    fullWidth
                    label="Quantity Received"
                    type="number"
                    value={receivedQuantity}
                    onChange={(e) => setReceivedQuantity(e.target.value)}
                    margin="normal"
                    inputProps={{ min: 1 }}
                  />

                  <Button
                    fullWidth
                    variant="contained"
                    color="success"
                    onClick={handleReceiveItems}
                    sx={{ mt: 2 }}
                  >
                    Confirm Receipt
                  </Button>
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Scan History */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Scan History ({scanHistory.length})
              </Typography>

              {scanHistory.length === 0 ? (
                <Typography color="textSecondary">No scans yet</Typography>
              ) : (
                <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
                  {scanHistory.map((scan, index) => (
                    <Card key={index} sx={{ mb: 2 }}>
                      <CardContent sx={{ pb: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                          <Box>
                            <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                              {scan.barcodeNumber}
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.5 }}>
                              {scan.productName}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              {scan.receivedQuantity} {scan.packagingType}(s) • {scan.timestamp}
                            </Typography>
                          </Box>
                          <Chip
                            icon={scan.status === 'received' ? <CheckCircleIcon /> : <WarningIcon />}
                            label={scan.status}
                            size="small"
                            color={getStatusColor(scan.status)}
                          />
                        </Box>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Pending Barcodes */}
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Pending Barcodes ({barcodes.filter(b => b.status !== 'received').length})
              </Typography>

              {barcodes.filter(b => b.status !== 'received').length === 0 ? (
                <Typography color="textSecondary">All barcodes received!</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                        <TableCell><strong>Barcode</strong></TableCell>
                        <TableCell><strong>Product</strong></TableCell>
                        <TableCell><strong>Type</strong></TableCell>
                        <TableCell><strong>Total</strong></TableCell>
                        <TableCell><strong>Received</strong></TableCell>
                        <TableCell><strong>Progress</strong></TableCell>
                        <TableCell><strong>Status</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {barcodes
                        .filter(b => b.status !== 'received')
                        .map(barcode => (
                          <TableRow key={barcode.id}>
                            <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                              {barcode.barcodeNumber}
                            </TableCell>
                            <TableCell>{barcode.productName}</TableCell>
                            <TableCell>
                              <Chip label={barcode.packagingType} size="small" />
                            </TableCell>
                            <TableCell>{barcode.totalPieces}</TableCell>
                            <TableCell>{barcode.receivedCount}</TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <Box sx={{ flex: 1 }}>
                                  <LinearProgress
                                    variant="determinate"
                                    value={getProgressPercentage(barcode)}
                                    sx={{ height: 6, borderRadius: 1 }}
                                  />
                                </Box>
                                <Typography variant="caption">
                                  {Math.round(getProgressPercentage(barcode))}%
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={barcode.status}
                                size="small"
                                color={getStatusColor(barcode.status)}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}

export default BarcodeScanner;
