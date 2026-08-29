import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, TextField, Button,
  Stack, Alert, InputAdornment
} from '@mui/material';
import KeyIcon from '@mui/icons-material/Key';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import api from '../utils/api';
import { useSnackbar } from '../context/SnackbarContext';

export default function ActivateLicense() {
  const navigate = useNavigate();
  const showSnackbar = useSnackbar();

  const [stage, setStage] = useState(0);
  const [licenseKey, setLicenseKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [extractedDetails, setExtractedDetails] = useState(null);

  const handleKeyChange = async (val) => {
    setLicenseKey(val);
    setErrorMsg('');
    setExtractedDetails(null);

    const keyTrimmed = val.trim();
    if (keyTrimmed.includes(':') && keyTrimmed.length > 32) {
      try {
        const res = await api.post('/licence/preview', { licenceToken: keyTrimmed });
        if (res.data.success && res.data.details) {
          setExtractedDetails(res.data.details);
        }
      } catch (err) {
        console.error('Preview extraction fail:', err);
      }
    }
  };

  const handleActivate = async (e) => {
    e.preventDefault();
    if (!licenseKey.trim()) return;

    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.post('/licence/extract', { licenceToken: licenseKey.trim() });
      setStage(2);
      showSnackbar(res.data.message, 'success');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to activate license. Please check the token.');
      showSnackbar(err.response?.data?.error || 'Invalid License Token', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh" bgcolor="background.default" px={2}>
      <Card sx={{ maxWidth: 480, width: '100%', borderRadius: 4, boxShadow: '0 15px 40px rgba(0,0,0,0.06)' }}>
        <CardContent sx={{ p: 4 }}>
          {stage === 0 && (
            <form onSubmit={handleActivate}>
              <Stack spacing={3} textAlign="center">
                <Box display="flex" justifyContent="center">
                  <Box display="flex" alignItems="center" justifyContent="center" width={60} height={60} borderRadius="50%" bgcolor="primary.light" color="primary.main">
                    <KeyIcon sx={{ fontSize: 32 }} />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="h5" fontWeight={800}>
                    Activate License
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Enter the license key provided by your platform administrator.
                  </Typography>
                </Box>

                {errorMsg && <Alert severity="error" sx={{ borderRadius: 2 }}>{errorMsg}</Alert>}

                <TextField
                  label="License Activation Key"
                  fullWidth multiline rows={3}
                  placeholder="Paste encrypted key here..."
                  value={licenseKey}
                  onChange={(e) => handleKeyChange(e.target.value)}
                  required
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><KeyIcon color="action" /></InputAdornment>
                  }}
                />

                {extractedDetails && (
                  <Card variant="outlined" sx={{ borderRadius: 3, border: '1px solid #cbd5e1', bgcolor: '#f8fafc', p: 2.5, textAlign: 'left' }}>
                    <Typography variant="subtitle2" fontWeight={800} color="primary.main" mb={1.5} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      🔑 Decrypted License Metadata
                    </Typography>
                    <Stack spacing={1}>
                      {extractedDetails.name && <Typography variant="body2"><strong>Shop Name:</strong> {extractedDetails.name}</Typography>}
                      {extractedDetails.pendingOwnerName && <Typography variant="body2"><strong>Owner Name:</strong> {extractedDetails.pendingOwnerName}</Typography>}
                      {extractedDetails.pendingOwnerEmail && <Typography variant="body2"><strong>Email:</strong> {extractedDetails.pendingOwnerEmail}</Typography>}
                      {extractedDetails.pendingOwnerMobile && <Typography variant="body2"><strong>Mobile:</strong> {extractedDetails.pendingOwnerMobile}</Typography>}
                      {extractedDetails.contact && !extractedDetails.pendingOwnerMobile && <Typography variant="body2"><strong>Contact:</strong> {extractedDetails.contact}</Typography>}
                      {extractedDetails.pendingOwnerRole && <Typography variant="body2"><strong>Role:</strong> <span style={{ textTransform: 'uppercase', color: '#1d4ed8', fontWeight: 'bold' }}>{extractedDetails.pendingOwnerRole}</span></Typography>}
                      {extractedDetails.planTier && <Typography variant="body2"><strong>Plan Tier:</strong> <span style={{ textTransform: 'uppercase', color: '#16a34a', fontWeight: 'bold' }}>{extractedDetails.planTier}</span></Typography>}
                      {extractedDetails.gstNumber && <Typography variant="body2"><strong>GST Number:</strong> {extractedDetails.gstNumber}</Typography>}
                      {extractedDetails.address && <Typography variant="body2"><strong>Address:</strong> {extractedDetails.address}</Typography>}
                      {extractedDetails.licenseStart && extractedDetails.licenseEnd && (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                          <strong>Validity:</strong> {new Date(extractedDetails.licenseStart).toLocaleDateString()} to {new Date(extractedDetails.licenseEnd).toLocaleDateString()}
                        </Typography>
                      )}
                    </Stack>
                  </Card>
                )}

                <Button type="submit" variant="contained" size="large" fullWidth disabled={loading}>
                  {loading ? 'Activating...' : 'Activate License'}
                </Button>

                <Button startIcon={<ArrowBackIcon />} color="inherit" onClick={() => navigate('/login')} size="small">
                  Back to Login
                </Button>
              </Stack>
            </form>
          )}

          {stage === 2 && (
            <Stack spacing={3} textAlign="center">
              <Box display="flex" justifyContent="center">
                <Box display="flex" alignItems="center" justifyContent="center" width={60} height={60} borderRadius="50%" bgcolor="success.light" color="success.main">
                  <CheckCircleIcon sx={{ fontSize: 35 }} />
                </Box>
              </Box>
              <Box>
                <Typography variant="h5" fontWeight={800}>
                  License Activated!
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Your license has been successfully activated. You can now log in.
                </Typography>
              </Box>

              <Alert severity="success" sx={{ borderRadius: 2, textAlign: 'left' }}>
                Use the admin mobile number and password configured during license creation to log in.
              </Alert>

              <Button variant="contained" size="large" fullWidth onClick={() => navigate('/login')}>
                Proceed to Login
              </Button>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
