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
  Grid,
  Divider,
  Alert,
  FormControlLabel,
  Switch,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { useSnackbar } from '../context/SnackbarContext';
import api from '../utils/api';

function Settings({ user, onLogout }) {
  const [settings, setSettings] = useState({
    companyInfo: {
      name: 'Renic Garments',
      tagline: 'Garment Distribution System',
      address: '',
      phone: '',
      email: '',
      gst: '',
    },
    challanNumberConfig: {
      prefix: 'CH',
      suffix: '',
      nextNumber: 1,
      padLength: 5,
      separator: '-'
    },
    invoiceNumberConfig: {
      prefix: 'INV',
      suffix: '',
      nextNumber: 1,
      padLength: 5,
      separator: '-'
    },
    quotationNumberConfig: {
      prefix: 'QT',
      suffix: '',
      nextNumber: 1,
      padLength: 5,
      separator: '-'
    },
    autoBackup: {
      enabled: false,
      path: '',
      frequency: 'daily',
      lastBackup: null
    }
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restorePath, setRestorePath] = useState('');
  const navigate = useNavigate();
  const showSnackbar = useSnackbar();

  // Load settings on mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await api.get('/settings');
      if (response.data.success) {
        setSettings(response.data.settings);
      }
    } catch (err) {
      setError('Failed to load settings');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      setError('');
      const response = await api.put('/settings', settings);
      if (response.data.success) {
        setSaved(true);
        localStorage.setItem('companyName', settings.companyInfo.name);
        window.dispatchEvent(new Event('storage'));
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      setError('Failed to save settings');
      console.error(err);
    }
  };

  const handleManualBackup = async () => {
    try {
      if (!settings.autoBackup?.path) {
        showSnackbar('Please enter a Backup Storage Path first', 'warning');
        return;
      }
      // Save current settings first so the server knows the latest backup path
      const saveRes = await api.put('/settings', settings);
      if (!saveRes.data.success) {
        throw new Error('Could not save settings before backup');
      }
      setBackingUp(true);
      const response = await api.post('/settings/manual-backup');
      if (response.data.success) {
        showSnackbar('Backup saved to: ' + response.data.path, 'success');
        fetchSettings();
      }
    } catch (err) {
      showSnackbar('Manual backup failed: ' + (err.response?.data?.error || err.message), 'error');
    } finally {
      setBackingUp(false);
    }
  };

  const handleRestore = async () => {
    if (!restorePath) {
      showSnackbar('Please enter the full path to the backup zip file', 'warning');
      return;
    }
    if (!window.confirm('WARNING: This will overwrite ALL current data. Proceed?')) return;

    try {
      setRestoring(true);
      const response = await api.post('/settings/restore', { filePath: restorePath });
      if (response.data.success) {
        showSnackbar('Database restored successfully! Logging out...', 'success');
        handleLogout();
      }
    } catch (err) {
      setError('Restore failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setRestoring(false);
    }
  };

  const handleResetSettings = async () => {
    if (window.confirm('Are you sure you want to reset all settings to defaults?')) {
      try {
        setError('');
        const response = await api.post('/settings/reset');
        if (response.data.success) {
          setSettings(response.data.settings);
          setSaved(true);
          setTimeout(() => setSaved(false), 3000);
        }
      } catch (err) {
        setError('Failed to reset settings');
        console.error(err);
      }
    }
  };

  const generatePreview = (config) => {
    const number = String(config.nextNumber).padStart(config.padLength, '0');
    return `${config.prefix}${config.separator}${number}${config.suffix}`;
  };

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  if (loading) {
    return (
      <>
        <AppBar position="static">
          <Toolbar>
            <Typography variant="h6" sx={{ flexGrow: 1 }}>
              Settings
            </Typography>
            <Button color="inherit" onClick={handleLogout}>
              Logout
            </Button>
          </Toolbar>
        </AppBar>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Typography>Loading settings...</Typography>
        </Container>
      </>
    );
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Settings
          </Typography>
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {saved && (
          <Alert severity="success" sx={{ mb: 2 }}>
            ✓ Settings saved successfully!
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Company Information */}
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Company Information
              </Typography>
              <Typography variant="body2" sx={{ color: '#666', mb: 2 }}>
                This information appears on all challans and invoices.
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Company Name"
                    value={settings.companyInfo?.name || ''}
                    onChange={(e) => setSettings({ ...settings, companyInfo: { ...settings.companyInfo, name: e.target.value } })}
                    placeholder="e.g., Renic Garments"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Tagline / Sub-heading"
                    value={settings.companyInfo?.tagline || ''}
                    onChange={(e) => setSettings({ ...settings, companyInfo: { ...settings.companyInfo, tagline: e.target.value } })}
                    placeholder="e.g., Garment Distribution System"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Phone Number"
                    value={settings.companyInfo?.phone || ''}
                    onChange={(e) => setSettings({ ...settings, companyInfo: { ...settings.companyInfo, phone: e.target.value } })}
                    placeholder="e.g., +91 98765 43210"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="GST Number"
                    value={settings.companyInfo?.gst || ''}
                    onChange={(e) => setSettings({ ...settings, companyInfo: { ...settings.companyInfo, gst: e.target.value } })}
                    placeholder="e.g., 29ABCDE1234F1Z5"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Email"
                    value={settings.companyInfo?.email || ''}
                    onChange={(e) => setSettings({ ...settings, companyInfo: { ...settings.companyInfo, email: e.target.value } })}
                    placeholder="e.g., contact@renicgarments.com"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Address"
                    value={settings.companyInfo?.address || ''}
                    onChange={(e) => setSettings({ ...settings, companyInfo: { ...settings.companyInfo, address: e.target.value } })}
                    placeholder="e.g., 123 Main St, Bengaluru"
                    multiline
                    rows={2}
                  />
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Challan Number Configuration */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Challan Number Configuration
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <TextField
                fullWidth
                label="Prefix"
                value={settings.challanNumberConfig.prefix}
                onChange={(e) => setSettings({
                  ...settings,
                  challanNumberConfig: {
                    ...settings.challanNumberConfig,
                    prefix: e.target.value
                  }
                })}
                margin="normal"
                placeholder="e.g., CH"
              />

              <TextField
                fullWidth
                label="Separator"
                value={settings.challanNumberConfig.separator}
                onChange={(e) => setSettings({
                  ...settings,
                  challanNumberConfig: {
                    ...settings.challanNumberConfig,
                    separator: e.target.value
                  }
                })}
                margin="normal"
                placeholder="e.g., -"
              />

              <TextField
                fullWidth
                label="Suffix"
                value={settings.challanNumberConfig.suffix}
                onChange={(e) => setSettings({
                  ...settings,
                  challanNumberConfig: {
                    ...settings.challanNumberConfig,
                    suffix: e.target.value
                  }
                })}
                margin="normal"
                placeholder="Optional"
              />

              <TextField
                fullWidth
                label="Next Number"
                type="number"
                value={settings.challanNumberConfig.nextNumber}
                onChange={(e) => setSettings({
                  ...settings,
                  challanNumberConfig: {
                    ...settings.challanNumberConfig,
                    nextNumber: parseInt(e.target.value) || 1
                  }
                })}
                margin="normal"
                inputProps={{ min: 1 }}
              />

              <TextField
                fullWidth
                label="Pad Length (zeros)"
                type="number"
                value={settings.challanNumberConfig.padLength}
                onChange={(e) => setSettings({
                  ...settings,
                  challanNumberConfig: {
                    ...settings.challanNumberConfig,
                    padLength: parseInt(e.target.value) || 5
                  }
                })}
                margin="normal"
                inputProps={{ min: 1, max: 10 }}
              />

              <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Preview:
                </Typography>
                <Typography variant="h6" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                  {generatePreview(settings.challanNumberConfig)}
                </Typography>
              </Box>
            </Paper>
          </Grid>

          {/* Invoice Number Configuration */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Invoice Number Configuration
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <TextField
                fullWidth
                label="Prefix"
                value={settings.invoiceNumberConfig.prefix}
                onChange={(e) => setSettings({
                  ...settings,
                  invoiceNumberConfig: {
                    ...settings.invoiceNumberConfig,
                    prefix: e.target.value
                  }
                })}
                margin="normal"
                placeholder="e.g., INV"
              />

              <TextField
                fullWidth
                label="Separator"
                value={settings.invoiceNumberConfig.separator}
                onChange={(e) => setSettings({
                  ...settings,
                  invoiceNumberConfig: {
                    ...settings.invoiceNumberConfig,
                    separator: e.target.value
                  }
                })}
                margin="normal"
                placeholder="e.g., -"
              />

              <TextField
                fullWidth
                label="Suffix"
                value={settings.invoiceNumberConfig.suffix}
                onChange={(e) => setSettings({
                  ...settings,
                  invoiceNumberConfig: {
                    ...settings.invoiceNumberConfig,
                    suffix: e.target.value
                  }
                })}
                margin="normal"
                placeholder="Optional"
              />

              <TextField
                fullWidth
                label="Next Number"
                type="number"
                value={settings.invoiceNumberConfig.nextNumber}
                onChange={(e) => setSettings({
                  ...settings,
                  invoiceNumberConfig: {
                    ...settings.invoiceNumberConfig,
                    nextNumber: parseInt(e.target.value) || 1
                  }
                })}
                margin="normal"
                inputProps={{ min: 1 }}
              />

              <TextField
                fullWidth
                label="Pad Length (zeros)"
                type="number"
                value={settings.invoiceNumberConfig.padLength}
                onChange={(e) => setSettings({
                  ...settings,
                  invoiceNumberConfig: {
                    ...settings.invoiceNumberConfig,
                    padLength: parseInt(e.target.value) || 5
                  }
                })}
                margin="normal"
                inputProps={{ min: 1, max: 10 }}
              />

              <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Preview:
                </Typography>
                <Typography variant="h6" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                  {generatePreview(settings.invoiceNumberConfig)}
                </Typography>
              </Box>
            </Paper>
          </Grid>

          {/* Quotation Number Configuration */}
          <Grid item xs={12} md={6}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Quotation Number Configuration
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <TextField
                fullWidth
                label="Prefix"
                value={settings.quotationNumberConfig.prefix}
                onChange={(e) => setSettings({
                  ...settings,
                  quotationNumberConfig: {
                    ...settings.quotationNumberConfig,
                    prefix: e.target.value
                  }
                })}
                margin="normal"
                placeholder="e.g., QT"
              />

              <TextField
                fullWidth
                label="Separator"
                value={settings.quotationNumberConfig.separator}
                onChange={(e) => setSettings({
                  ...settings,
                  quotationNumberConfig: {
                    ...settings.quotationNumberConfig,
                    separator: e.target.value
                  }
                })}
                margin="normal"
                placeholder="e.g., -"
              />

              <TextField
                fullWidth
                label="Suffix"
                value={settings.quotationNumberConfig.suffix}
                onChange={(e) => setSettings({
                  ...settings,
                  quotationNumberConfig: {
                    ...settings.quotationNumberConfig,
                    suffix: e.target.value
                  }
                })}
                margin="normal"
                placeholder="Optional"
              />

              <TextField
                fullWidth
                label="Next Number"
                type="number"
                value={settings.quotationNumberConfig.nextNumber}
                onChange={(e) => setSettings({
                  ...settings,
                  quotationNumberConfig: {
                    ...settings.quotationNumberConfig,
                    nextNumber: parseInt(e.target.value) || 1
                  }
                })}
                margin="normal"
                inputProps={{ min: 1 }}
              />

              <TextField
                fullWidth
                label="Pad Length (zeros)"
                type="number"
                value={settings.quotationNumberConfig.padLength}
                onChange={(e) => setSettings({
                  ...settings,
                  quotationNumberConfig: {
                    ...settings.quotationNumberConfig,
                    padLength: parseInt(e.target.value) || 5
                  }
                })}
                margin="normal"
                inputProps={{ min: 1, max: 10 }}
              />

              <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Preview:
                </Typography>
                <Typography variant="h6" sx={{ fontFamily: 'monospace', fontWeight: 'bold' }}>
                  {generatePreview(settings.quotationNumberConfig)}
                </Typography>
              </Box>
            </Paper>
          </Grid>

          {/* Auto Backup Configuration */}
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold' }}>
                Auto Backup Settings
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2} alignItems="flex-start">
                <Grid item xs={12}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={settings.autoBackup?.enabled || false}
                        onChange={(e) => setSettings({ ...settings, autoBackup: { ...settings.autoBackup, enabled: e.target.checked } })}
                      />
                    }
                    label="Enable Auto Backup"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Backup Storage Path"
                    value={settings.autoBackup?.path || ''}
                    onChange={(e) => setSettings({ ...settings, autoBackup: { ...settings.autoBackup, path: e.target.value } })}
                    placeholder="e.g., D:\Backups\ERP"
                    disabled={!settings.autoBackup?.enabled}
                    helperText="Enter the full absolute folder path (e.g., D:\Backups\ERP)"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth disabled={!settings.autoBackup?.enabled}>
                    <InputLabel>Backup Frequency</InputLabel>
                    <Select
                      value={settings.autoBackup?.frequency || 'daily'}
                      label="Backup Frequency"
                      onChange={(e) => setSettings({ ...settings, autoBackup: { ...settings.autoBackup, frequency: e.target.value } })}
                    >
                      <MenuItem value="1h">Every 1 Hour</MenuItem>
                      <MenuItem value="daily">Daily</MenuItem>
                      <MenuItem value="weekly">Weekly</MenuItem>
                    </Select>
                    <Typography variant="caption" sx={{ color: 'transparent', px: 1.75, pt: 0.5 }}>
                      placeholder
                    </Typography>
                  </FormControl>
                </Grid>
                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                    <Button
                      variant="contained"
                      color="secondary"
                      onClick={handleManualBackup}
                      disabled={backingUp || !settings.autoBackup?.path}
                      sx={{ height: 40 }}
                    >
                      {backingUp ? 'Creating Backup...' : 'Backup Now (Manual)'}
                    </Button>
                    {settings.autoBackup?.lastBackup && (
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', height: 40 }}
                      >
                        Last backup: {new Date(settings.autoBackup.lastBackup).toLocaleString()}
                      </Typography>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Database Restore */}
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3, border: '1px solid #ff9800' }}>
              <Typography variant="h6" gutterBottom sx={{ fontWeight: 'bold', color: '#e65100' }}>
                Restore Database
              </Typography>
              <Typography variant="body2" sx={{ mb: 2 }}>
                Select a previously created backup file (.zip) to restore the system.
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2} alignItems="flex-start">
                <Grid item xs={12} sm={9}>
                  <TextField
                    fullWidth
                    label="Backup File Full Path"
                    value={restorePath}
                    onChange={(e) => setRestorePath(e.target.value)}
                    placeholder="e.g., D:\Backups\ERP\db-backup-2024-06-14.zip"
                    helperText="Enter the full absolute path of the backup file on the server."
                  />
                </Grid>
                <Grid item xs={12} sm={3}>
                  <Button
                    fullWidth
                    variant="outlined"
                    color="error"
                    onClick={handleRestore}
                    disabled={restoring || !restorePath}
                    sx={{ height: 56 }}
                  >
                    {restoring ? 'Restoring...' : 'Restore Now'}
                  </Button>
                </Grid>
              </Grid>
            </Paper>
          </Grid>

          {/* Stock & Barcode SKU Configuration */}
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, mb: 2, color: '#007185' }}>
                📦 Stock & Barcode SKU Configuration
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="SKU Prefix"
                    size="small"
                    fullWidth
                    value={settings.stockConfig?.skuPrefix ?? 'RG'}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      stockConfig: { ...(prev.stockConfig || {}), skuPrefix: e.target.value }
                    }))}
                    helperText="e.g. RG → labels like RG-0001"
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl size="small" fullWidth>
                    <InputLabel>Label Mode</InputLabel>
                    <Select
                      label="Label Mode"
                      value={settings.stockConfig?.skuMode ?? 'piece'}
                      onChange={e => setSettings(prev => ({
                        ...prev,
                        stockConfig: { ...(prev.stockConfig || {}), skuMode: e.target.value }
                      }))}
                    >
                      <MenuItem value="piece">Piece — 1 label per unit (50 qty → 50 labels)</MenuItem>
                      <MenuItem value="bulk">Bulk — 1 label per bundle (50 qty ÷ 12 bulk → 4 bulk + 2 piece labels)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                {(settings.stockConfig?.skuMode ?? 'piece') === 'bulk' && (
                  <Grid item xs={12} sm={4}>
                    <TextField
                      label="Pieces per Bulk Bundle"
                      size="small"
                      fullWidth
                      type="number"
                      inputProps={{ min: 2 }}
                      value={settings.stockConfig?.bulkSize ?? 12}
                      onChange={e => setSettings(prev => ({
                        ...prev,
                        stockConfig: { ...(prev.stockConfig || {}), bulkSize: Math.max(2, parseInt(e.target.value) || 12) }
                      }))}
                      helperText="Number of pieces that make 1 bulk label"
                    />
                  </Grid>
                )}
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="SKU Number Pad Length"
                    size="small"
                    fullWidth
                    type="number"
                    inputProps={{ min: 2, max: 10 }}
                    value={settings.stockConfig?.skuPadLength ?? 4}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      stockConfig: { ...(prev.stockConfig || {}), skuPadLength: Math.max(2, parseInt(e.target.value) || 4) }
                    }))}
                    helperText="Zero-padding digits for sequential number"
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="Next SKU Number"
                    size="small"
                    fullWidth
                    type="number"
                    inputProps={{ min: 1 }}
                    value={settings.stockConfig?.skuNextNumber ?? 1}
                    onChange={e => setSettings(prev => ({
                      ...prev,
                      stockConfig: { ...(prev.stockConfig || {}), skuNextNumber: Math.max(1, parseInt(e.target.value) || 1) }
                    }))}
                    helperText="Auto-increments with each stock creation"
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Box sx={{ p: 1.5, border: '2px dashed #007185', borderRadius: 1, textAlign: 'center', background: '#f2f9fa' }}>
                    <Typography variant="caption" sx={{ color: '#565959', display: 'block' }}>
                      Preview SKU
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#007185', letterSpacing: 2, fontFamily: 'monospace' }}>
                      {(settings.stockConfig?.skuPrefix ?? 'RG')}-{String(settings.stockConfig?.skuNextNumber ?? 1).padStart(settings.stockConfig?.skuPadLength ?? 4, '0')}
                    </Typography>
                    {(settings.stockConfig?.skuMode ?? 'piece') === 'bulk' && (
                      <Typography variant="caption" sx={{ color: '#007185' }}>
                        Bulk size: {settings.stockConfig?.bulkSize ?? 12} pcs/bundle
                      </Typography>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </Paper>
          </Grid>


          <Grid item xs={12}>
            <Paper elevation={3} sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleSaveSettings}
                  sx={{ flex: 1, minWidth: 150 }}
                >
                  Save Settings
                </Button>
                <Button
                  variant="outlined"
                  color="warning"
                  onClick={handleResetSettings}
                  sx={{ flex: 1, minWidth: 150 }}
                >
                  Reset to Defaults
                </Button>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/')}
                  sx={{ flex: 1, minWidth: 150 }}
                >
                  Back to Dashboard
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}

export default Settings;