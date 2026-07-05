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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import DownloadIcon from '@mui/icons-material/Download';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import api from '../utils/api';

// Simple barcode generator using canvas
const generateBarcode = (value) => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  canvas.width = 300;
  canvas.height = 100;
  
  // White background
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw barcode pattern (simplified)
  ctx.fillStyle = 'black';
  const barWidth = 2;
  const barHeight = 60;
  let x = 20;
  
  for (let i = 0; i < value.length; i++) {
    const charCode = value.charCodeAt(i);
    for (let j = 0; j < 8; j++) {
      if ((charCode >> j) & 1) {
        ctx.fillRect(x, 10, barWidth, barHeight);
      }
      x += barWidth;
    }
  }
  
  // Draw text
  ctx.fillStyle = 'black';
  ctx.font = '14px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(value, canvas.width / 2, 85);
  
  return canvas.toDataURL('image/png');
};

function BarcodeGenerator({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [barcodes, setBarcodes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [barcodeImage, setBarcodeImage] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    productId: '',
    productName: '',
    challanId: '',
    quantity: 1,
    packagingType: '',
    parentCategoryFactor: 1,
  });
  const [generatedBarcode, setGeneratedBarcode] = useState(null);
  const barcodeRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, barcodesRes, categoriesRes] = await Promise.all([
        api.get('/products'),
        api.get('/barcodes'),
        api.get('/packaging-categories')
      ]);
      setProducts(productsRes.data.products || []);
      setBarcodes(barcodesRes.data.barcodes || []);
      setCategories(categoriesRes.data.categories || []);
      
      // Set default packaging type to first non-base category
      if (categoriesRes.data.categories && categoriesRes.data.categories.length > 0) {
        setFormData(prev => ({
          ...prev,
          packagingType: categoriesRes.data.categories[0].id
        }));
      }
    } catch (err) {
      setError('Error loading data');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateBreakdown = () => {
    const qty = parseInt(formData.quantity) || 0;
    const selectedCategory = categories.find(c => c.id === formData.packagingType);
    
    if (!selectedCategory) {
      return { breakdown: {}, totalPieces: 0 };
    }

    let breakdown = {};
    let totalPieces = qty;

    // Calculate total pieces based on category hierarchy
    if (selectedCategory.level > 1) {
      // Find all parent categories and multiply conversion factors
      let currentCategory = selectedCategory;
      let multiplier = 1;
      
      while (currentCategory.level > 1) {
        multiplier *= currentCategory.conversionFactor;
        const parent = categories.find(c => c.id === currentCategory.parentCategory);
        if (!parent) break;
        currentCategory = parent;
      }
      
      totalPieces = qty * multiplier;
    }

    breakdown[formData.packagingType] = qty;
    breakdown.totalPieces = totalPieces;

    return { breakdown, totalPieces };
  };

  const handleGenerateBarcode = async () => {
    try {
      setError('');
      setSuccess('');

      if (!formData.productId || !formData.quantity) {
        setError('Please select product and enter quantity');
        return;
      }

      const response = await api.post('/api/barcodes', formData);
      
      if (response.data.success) {
        const barcode = response.data.barcode;
        setGeneratedBarcode(barcode);
        
        // Generate barcode image
        const barcodeImg = generateBarcode(barcode.barcodeNumber);
        setBarcodeImage(barcodeImg);
        
        setSuccess(`Barcode generated: ${barcode.barcodeNumber}`);
        
        // Refresh barcodes list
        fetchData();
        
        // Reset form
        setTimeout(() => {
          setFormData({
            productId: '',
            productName: '',
            challanId: '',
            quantity: 1,
            packagingType: 'piece',
            piecesPerPocket: 100,
            pocketsPerBulk: 100
          });
        }, 1000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error generating barcode');
      console.error(err);
    }
  };

  const handlePrint = () => {
    if (!barcodeImage || !generatedBarcode) return;
    const printWindow = window.open('', '', 'height=600,width=800');
    const { breakdown, totalPieces } = calculateBreakdown();
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Print Barcode</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .barcode-container { text-align: center; margin-bottom: 30px; }
            .barcode-container img { max-width: 100%; }
            .details { margin-top: 20px; text-align: left; }
            .details p { margin: 5px 0; }
            .label { font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="barcode-container">
            <img src="${barcodeImage}" />
          </div>
          <div class="details">
            <p><span class="label">Product:</span> ${generatedBarcode.productName}</p>
            <p><span class="label">Barcode:</span> ${generatedBarcode.barcodeNumber}</p>
            <p><span class="label">Packaging Type:</span> ${generatedBarcode.packagingType}</p>
            <p><span class="label">Quantity:</span> ${generatedBarcode.quantity} ${generatedBarcode.packagingType}(s)</p>
            <p><span class="label">Total Pieces:</span> ${totalPieces}</p>
            <p><span class="label">Date:</span> ${new Date().toLocaleDateString()}</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const handleDownload = () => {
    if (!barcodeImage || !generatedBarcode) return;
    const link = document.createElement('a');
    link.href = barcodeImage;
    link.download = `barcode-${generatedBarcode.barcodeNumber}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const { breakdown, totalPieces } = calculateBreakdown();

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
            Barcode Generator - Hierarchical Packaging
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
          {/* Generator Section */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Create Barcode with Packaging Hierarchy
              </Typography>

              <FormControl fullWidth margin="normal">
                <InputLabel>Select Product</InputLabel>
                <Select
                  value={formData.productId}
                  onChange={(e) => {
                    const product = products.find(p => p.id === e.target.value);
                    setFormData({
                      ...formData,
                      productId: e.target.value,
                      productName: product?.productName || ''
                    });
                  }}
                  label="Select Product"
                >
                  {products.map(product => (
                    <MenuItem key={product.id} value={product.id}>
                      {product.productName} (SKU: {product.sku})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Challan ID (Optional)"
                value={formData.challanId}
                onChange={(e) => setFormData({ ...formData, challanId: e.target.value })}
                margin="normal"
              />

              <FormControl fullWidth margin="normal">
                <InputLabel>Packaging Type</InputLabel>
                <Select
                  value={formData.packagingType}
                  onChange={(e) => setFormData({ ...formData, packagingType: e.target.value })}
                  label="Packaging Type"
                >
                  {categories.map(category => (
                    <MenuItem key={category.id} value={category.id}>
                      {category.name} (Level {category.level})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                fullWidth
                label="Quantity"
                type="number"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                margin="normal"
                inputProps={{ min: 1 }}
              />

              <Box sx={{ mt: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 1 }}>
                  Breakdown:
                </Typography>
                {breakdown.bulks && (
                  <Typography variant="body2">
                    • {breakdown.bulks} Bulk(s)
                  </Typography>
                )}
                {breakdown.pockets && (
                  <Typography variant="body2">
                    • {breakdown.pockets} Pocket(s)
                  </Typography>
                )}
                <Typography variant="body2">
                  • {breakdown.pieces} Piece(s)
                </Typography>
                <Typography variant="h6" sx={{ mt: 1, color: '#1565c0', fontWeight: 'bold' }}>
                  Total: {totalPieces} pieces
                </Typography>
              </Box>

              <Button
                fullWidth
                variant="contained"
                color="primary"
                onClick={handleGenerateBarcode}
                sx={{ mt: 3 }}
              >
                Generate Barcode
              </Button>
            </Paper>
          </Grid>

          {/* Preview Section */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Barcode Preview
              </Typography>

              {barcodeImage && generatedBarcode ? (
                <Box sx={{ textAlign: 'center' }}>
                  <img
                    ref={barcodeRef}
                    src={barcodeImage}
                    alt="Generated Barcode"
                    style={{ maxWidth: '100%', marginBottom: '20px', border: '1px solid #ddd', padding: '10px' }}
                  />
                  <Box sx={{ mb: 2, p: 2, bgcolor: '#f9f9f9', borderRadius: 1 }}>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Barcode:</strong> {generatedBarcode.barcodeNumber}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Product:</strong> {generatedBarcode.productName}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Type:</strong> {generatedBarcode.packagingType}
                    </Typography>
                    <Typography variant="body2">
                      <strong>Total Pieces:</strong> {generatedBarcode.totalPieces}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                    <Button
                      variant="contained"
                      startIcon={<PrintIcon />}
                      onClick={handlePrint}
                    >
                      Print
                    </Button>
                    <Button
                      variant="contained"
                      color="secondary"
                      startIcon={<DownloadIcon />}
                      onClick={handleDownload}
                    >
                      Download
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box sx={{ textAlign: 'center', py: 6, color: 'gray' }}>
                  <QrCode2Icon sx={{ fontSize: 60, mb: 2, opacity: 0.3 }} />
                  <Typography>Generate a barcode to see preview</Typography>
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Generated Barcodes List */}
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Generated Barcodes ({barcodes.length})
              </Typography>

              {barcodes.length === 0 ? (
                <Typography color="textSecondary">No barcodes generated yet</Typography>
              ) : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                        <TableCell><strong>Barcode</strong></TableCell>
                        <TableCell><strong>Product</strong></TableCell>
                        <TableCell><strong>Type</strong></TableCell>
                        <TableCell><strong>Quantity</strong></TableCell>
                        <TableCell><strong>Total Pieces</strong></TableCell>
                        <TableCell><strong>Received</strong></TableCell>
                        <TableCell><strong>Status</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {barcodes.map(barcode => (
                        <TableRow key={barcode.id}>
                          <TableCell sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                            {barcode.barcodeNumber}
                          </TableCell>
                          <TableCell>{barcode.productName}</TableCell>
                          <TableCell>
                            <Chip
                              label={barcode.packagingType}
                              size="small"
                              color={barcode.packagingType === 'bulk' ? 'primary' : 'default'}
                            />
                          </TableCell>
                          <TableCell>{barcode.quantity}</TableCell>
                          <TableCell>{barcode.totalPieces}</TableCell>
                          <TableCell>{barcode.receivedCount}</TableCell>
                          <TableCell>
                            <Chip
                              label={barcode.status}
                              size="small"
                              color={barcode.status === 'received' ? 'success' : barcode.status === 'partially_received' ? 'warning' : 'default'}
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

export default BarcodeGenerator;
