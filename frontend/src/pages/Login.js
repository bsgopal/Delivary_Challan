import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, TextField, Button, Box, Typography, Alert,
  CircularProgress, Card, Tabs, Tab, Stepper, Step,
  StepLabel, InputAdornment, IconButton
} from '@mui/material';
import LockIcon from '@mui/icons-material/Lock';
import PhoneIcon from '@mui/icons-material/Phone';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import api from '../utils/api';

// Tab panels
function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 3 }}>{children}</Box> : null;
}

function Login({ setUser }) {
  const [tab, setTab] = useState(0); // 0=Login, 1=Forgot, 2=Activate Licence
  const navigate = useNavigate();

  // Login state
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Forgot password state
  const [fpMobile, setFpMobile] = useState('');
  const [fpOtp, setFpOtp] = useState('');
  const [fpNewPassword, setFpNewPassword] = useState('');
  const [fpStep, setFpStep] = useState(0); // 0=enter mobile, 1=enter OTP+new password
  const [fpMessage, setFpMessage] = useState('');
  const [fpError, setFpError] = useState('');
  const [fpLoading, setFpLoading] = useState(false);

  // Licence activation state
  const [licToken, setLicToken] = useState('');
  const [licOtp, setLicOtp] = useState('');
  const [licStep, setLicStep] = useState(0); // 0=paste token, 1=enter OTP
  const [licMessage, setLicMessage] = useState('');
  const [licError, setLicError] = useState('');
  const [licLoading, setLicLoading] = useState(false);
  const [licIsRenewal, setLicIsRenewal] = useState(false);
  const [licCompanyName, setLicCompanyName] = useState('');

  // Check for licence-expired flag from api interceptor
  const [licExpiredAlert, setLicExpiredAlert] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('licenceExpired') === '1') {
      setLicExpiredAlert(true);
      localStorage.removeItem('licenceExpired');
    }
  }, []);

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await api.post('/auth/login', { mobileNumber, password });
      if (response.data.success) {
        localStorage.setItem('authToken', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        localStorage.setItem('loginTime', new Date().toISOString());
        localStorage.setItem('isPlatformOwner', response.data.isPlatformOwner ? '1' : '0');
        setUser(response.data.user);
        navigate('/');
      }
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  };

  // ── Forgot password ────────────────────────────────────────────────────────
  const handleFpRequestOtp = async (e) => {
    e.preventDefault();
    setFpError('');
    setFpLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { mobileNumber: fpMobile });
      setFpMessage(res.data.message);
      setFpStep(1);
    } catch (err) {
      setFpError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setFpLoading(false);
    }
  };

  const handleFpReset = async (e) => {
    e.preventDefault();
    setFpError('');
    setFpLoading(true);
    try {
      const res = await api.post('/auth/reset-password', { mobileNumber: fpMobile, otp: fpOtp, newPassword: fpNewPassword });
      setFpMessage(res.data.message + ' – You can now log in.');
      setFpStep(2);
    } catch (err) {
      setFpError(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setFpLoading(false);
    }
  };

  // ── Licence activation ─────────────────────────────────────────────────────
  const handleLicRequestOtp = async (e) => {
    e.preventDefault();
    setLicError('');
    setLicLoading(true);
    try {
      const res = await api.post('/licence/activate/request-otp', { licenceToken: licToken.trim() });
      setLicMessage(res.data.message);
      setLicIsRenewal(res.data.isRenewal);
      setLicCompanyName(res.data.companyName || '');
      setLicStep(1);
    } catch (err) {
      setLicError(err.response?.data?.error || 'Invalid licence token');
    } finally {
      setLicLoading(false);
    }
  };

  const handleLicActivate = async (e) => {
    e.preventDefault();
    setLicError('');
    setLicLoading(true);
    try {
      const res = await api.post('/licence/activate', { licenceToken: licToken.trim(), otp: licOtp });
      setLicMessage(res.data.message + (res.data.expiryDate ? ` – Valid until ${new Date(res.data.expiryDate).toLocaleDateString('en-IN')}` : ''));
      setLicStep(2);
    } catch (err) {
      setLicError(err.response?.data?.error || 'Activation failed');
    } finally {
      setLicLoading(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', py: 4 }}>
      <Container maxWidth="sm">
        <Card sx={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3)', borderRadius: '16px', overflow: 'hidden' }}>

          {/* Header */}
          <Box sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', color: 'white', p: 4, textAlign: 'center' }}>
            <Box sx={{ fontSize: '3rem', mb: 1 }}>📦</Box>
            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5 }}>Delivery Challan ERP</Typography>
            <Typography variant="body2" sx={{ opacity: 0.9 }}>Garment Distribution Platform</Typography>
          </Box>

          <Box sx={{ p: 3 }}>
            {licExpiredAlert && (
              <Alert severity="error" sx={{ mb: 2 }}>
                Your licence has expired. Please contact the platform administrator to renew.
              </Alert>
            )}

            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ mb: 1 }}>
              <Tab label="Login" />
              <Tab label="Forgot Password" />
              <Tab label="Activate Licence" />
            </Tabs>

            {/* ── Login Tab ── */}
            <TabPanel value={tab} index={0}>
              {loginError && <Alert severity="error" sx={{ mb: 2 }}>{loginError}</Alert>}
              <form onSubmit={handleLogin}>
                <TextField
                  fullWidth label="Mobile Number" type="tel" value={mobileNumber}
                  onChange={e => setMobileNumber(e.target.value)} required disabled={loginLoading}
                  InputProps={{ startAdornment: <InputAdornment position="start"><PhoneIcon /></InputAdornment> }}
                  sx={{ mb: 2 }}
                />
                <TextField
                  fullWidth label="Password" type={showPassword ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} required disabled={loginLoading}
                  InputProps={{
                    startAdornment: <InputAdornment position="start"><LockIcon /></InputAdornment>,
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPassword(v => !v)} edge="end">
                          {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                      </InputAdornment>
                    )
                  }}
                  sx={{ mb: 3 }}
                />
                <Button fullWidth variant="contained" size="large" type="submit" disabled={loginLoading}
                  sx={{ background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)', fontWeight: 700, py: 1.5, textTransform: 'none', fontSize: '1rem' }}>
                  {loginLoading ? <CircularProgress size={24} sx={{ color: 'white' }} /> : 'Sign In'}
                </Button>
              </form>
            </TabPanel>

            {/* ── Forgot Password Tab ── */}
            <TabPanel value={tab} index={1}>
              {fpMessage && <Alert severity={fpStep === 2 ? 'success' : 'info'} sx={{ mb: 2 }}>{fpMessage}</Alert>}
              {fpError && <Alert severity="error" sx={{ mb: 2 }}>{fpError}</Alert>}

              {fpStep === 0 && (
                <form onSubmit={handleFpRequestOtp}>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Enter your registered mobile number. An OTP will be sent to your email.
                  </Typography>
                  <TextField fullWidth label="Registered Mobile Number" value={fpMobile} onChange={e => setFpMobile(e.target.value)} required disabled={fpLoading} sx={{ mb: 2 }} />
                  <Button fullWidth variant="contained" type="submit" disabled={fpLoading} sx={{ textTransform: 'none' }}>
                    {fpLoading ? <CircularProgress size={20} /> : 'Send OTP'}
                  </Button>
                </form>
              )}

              {fpStep === 1 && (
                <form onSubmit={handleFpReset}>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Enter the OTP sent to your email and set a new password.
                  </Typography>
                  <TextField fullWidth label="OTP" value={fpOtp} onChange={e => setFpOtp(e.target.value)} required disabled={fpLoading} sx={{ mb: 2 }} />
                  <TextField fullWidth label="New Password" type="password" value={fpNewPassword} onChange={e => setFpNewPassword(e.target.value)} required disabled={fpLoading} sx={{ mb: 2 }} />
                  <Button fullWidth variant="contained" type="submit" disabled={fpLoading} sx={{ textTransform: 'none', mb: 1 }}>
                    {fpLoading ? <CircularProgress size={20} /> : 'Reset Password'}
                  </Button>
                  <Button fullWidth variant="text" onClick={() => setFpStep(0)} disabled={fpLoading} sx={{ textTransform: 'none' }}>Back</Button>
                </form>
              )}

              {fpStep === 2 && (
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body1" sx={{ mb: 2 }}>✅ {fpMessage}</Typography>
                  <Button variant="contained" onClick={() => { setTab(0); setFpStep(0); setFpMobile(''); setFpOtp(''); setFpNewPassword(''); setFpMessage(''); }} sx={{ textTransform: 'none' }}>
                    Go to Login
                  </Button>
                </Box>
              )}
            </TabPanel>

            {/* ── Activate Licence Tab ── */}
            <TabPanel value={tab} index={2}>
              {licMessage && <Alert severity={licStep === 2 ? 'success' : 'info'} sx={{ mb: 2 }}>{licMessage}</Alert>}
              {licError && <Alert severity="error" sx={{ mb: 2 }}>{licError}</Alert>}

              <Stepper activeStep={licStep} sx={{ mb: 3 }}>
                <Step><StepLabel>Paste Licence</StepLabel></Step>
                <Step><StepLabel>Verify OTP</StepLabel></Step>
                <Step><StepLabel>Activated</StepLabel></Step>
              </Stepper>

              {licStep === 0 && (
                <form onSubmit={handleLicRequestOtp}>
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    Paste the licence token provided by your platform administrator to renew an existing licence.
                    If you received login credentials, go to the <strong>Login</strong> tab directly.
                  </Typography>
                  <TextField
                    fullWidth multiline rows={4} label="Licence Token"
                    value={licToken} onChange={e => setLicToken(e.target.value)}
                    required disabled={licLoading}
                    placeholder="Paste your licence token here..."
                    sx={{ mb: 2, fontFamily: 'monospace', fontSize: '12px' }}
                  />
                  <Button fullWidth variant="contained" type="submit" disabled={licLoading || !licToken.trim()}
                    startIcon={<VpnKeyIcon />} sx={{ textTransform: 'none' }}>
                    {licLoading ? <CircularProgress size={20} /> : 'Verify Licence'}
                  </Button>
                </form>
              )}

              {licStep === 1 && (
                <form onSubmit={handleLicActivate}>
                  {licCompanyName && <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>Company: {licCompanyName}</Typography>}
                  <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                    An OTP has been sent to the registered email. Enter it to {licIsRenewal ? 'renew' : 'activate'} the licence.
                  </Typography>
                  <TextField fullWidth label="OTP" value={licOtp} onChange={e => setLicOtp(e.target.value)} required disabled={licLoading} sx={{ mb: 2 }} />
                  <Button fullWidth variant="contained" type="submit" disabled={licLoading || !licOtp}
                    sx={{ textTransform: 'none', mb: 1 }}>
                    {licLoading ? <CircularProgress size={20} /> : (licIsRenewal ? 'Renew Licence' : 'Activate Licence')}
                  </Button>
                  <Button fullWidth variant="text" onClick={() => { setLicStep(0); setLicOtp(''); }} disabled={licLoading} sx={{ textTransform: 'none' }}>Back</Button>
                </form>
              )}

              {licStep === 2 && (
                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body1" sx={{ mb: 2 }}>✅ {licMessage}</Typography>
                  <Button variant="contained" onClick={() => { setTab(0); setLicStep(0); setLicToken(''); setLicOtp(''); setLicMessage(''); }} sx={{ textTransform: 'none' }}>
                    Go to Login
                  </Button>
                </Box>
              )}
            </TabPanel>
          </Box>

          <Box sx={{ backgroundColor: '#f8f9fa', borderTop: '1px solid #e0e0e0', p: 2, textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: '#999' }}>
              © {new Date().getFullYear()} Delivery Challan ERP. All rights reserved.
            </Typography>
          </Box>
        </Card>
      </Container>
    </Box>
  );
}

export default Login;
