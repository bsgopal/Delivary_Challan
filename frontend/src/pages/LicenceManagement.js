import React, { useState, useEffect } from 'react';
import {
  Select, MenuItem,
  Box, Typography, Card, CardContent, Button, TextField, Grid,
  Alert, CircularProgress, Chip, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper,
  Dialog, DialogTitle, DialogContent, DialogActions, Stepper,
  Step, StepLabel, IconButton
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import AddIcon from '@mui/icons-material/Add';
import BlockIcon from '@mui/icons-material/Block';
import api from '../utils/api';

const statusColor = {
  pending_activation: 'warning',
  active: 'success',
  expired: 'error',
  revoked: 'default'
};

export default function LicenceManagement() {
  const [licences, setLicences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [step, setStep] = useState(0); // 0=form, 1=otp, 2=done
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [generatedToken, setGeneratedToken] = useState('');
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    companyName: '', mobileNumber: '', email: '', adminMobile: '',
    adminPassword: '', validityDays: 365, amount: '', notes: ''
  });
  const [otp, setOtp] = useState('');
  const [sessionKey, setSessionKey] = useState('');

  const fetchLicences = async () => {
    try {
      const res = await api.get('/licence/list');
      setLicences(res.data.licences || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLicences(); }, []);

  const handleFormChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleRequestOtp = async () => {
    setError('');
    setGenLoading(true);
    try {
      const res = await api.post('/licence/generate/request-otp', form);
      setSessionKey(res.data.sessionKey || '');
      setStep(1);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setGenLoading(false);
    }
  };

  const handleGenerate = async () => {
    setError('');
    setGenLoading(true);
    try {
      const res = await api.post('/licence/generate', { ...form, otp, sessionKey });
      setGeneratedToken(res.data.licenceToken);
      setStep(2);
      setSuccess('Licence generated successfully!');
      fetchLicences();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate licence');
    } finally {
      setGenLoading(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.put('/licence/status/' + id, { status: newStatus });
      fetchLicences();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handleRevoke = async (id, companyName) => {
    if (!window.confirm(`Revoke licence for ${companyName}? This will immediately lock them out.`)) return;
    try {
      await api.put(`/licence/revoke/${id}`);
      fetchLicences();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to revoke');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setStep(0);
    setOtp('');
    setSessionKey('');
    setError('');
    setGeneratedToken('');
    setForm({ companyName: '', mobileNumber: '', email: '', adminMobile: '', adminPassword: '', validityDays: 365, amount: '', notes: '' });
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={700}>Licence Management</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)} sx={{ textTransform: 'none' }}>
          Generate New Licence
        </Button>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total', value: licences.length, color: '#1565c0' },
          { label: 'Active', value: licences.filter(l => l.status === 'active').length, color: '#2e7d32' },
          { label: 'Expired', value: licences.filter(l => l.status === 'expired').length, color: '#c62828' },
          { label: 'Pending', value: licences.filter(l => l.status === 'pending_activation').length, color: '#e65100' },
        ].map(stat => (
          <Grid item xs={6} md={3} key={stat.label}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h3" fontWeight={700} sx={{ color: stat.color }}>{stat.value}</Typography>
                <Typography variant="body2" color="text.secondary">{stat.label} Licences</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Licence Table */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><strong>Company</strong></TableCell>
                <TableCell><strong>Mobile</strong></TableCell>
                <TableCell><strong>Email</strong></TableCell>
                <TableCell><strong>Validity</strong></TableCell>
                <TableCell><strong>Expiry</strong></TableCell>
                <TableCell><strong>Days Left</strong></TableCell>
                <TableCell><strong>Amount</strong></TableCell>
                <TableCell><strong>Status</strong></TableCell>
                <TableCell><strong>Renewals</strong></TableCell>
                <TableCell><strong>Actions</strong></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {licences.map(l => (
                <TableRow key={l._id} hover>
                  <TableCell>{l.companyName}</TableCell>
                  <TableCell>{l.mobileNumber}</TableCell>
                  <TableCell>{l.email}</TableCell>
                  <TableCell>{l.validityDays}d</TableCell>
                  <TableCell>{l.expiryDate ? new Date(l.expiryDate).toLocaleDateString('en-IN') : '—'}</TableCell>
                  <TableCell>
                    {l.daysLeft !== null
                      ? <Chip label={`${l.daysLeft}d`} size="small" color={l.daysLeft <= 7 ? 'error' : l.daysLeft <= 30 ? 'warning' : 'success'} />
                      : '—'}
                  </TableCell>
                  <TableCell>₹{l.amount || 0}</TableCell>
                  <TableCell>
                    <Select size="small" value={l.status} onChange={(e) => handleStatusChange(l._id, e.target.value)} sx={{ minWidth: 120, height: 32, fontSize: '0.8rem' }}><MenuItem value="pending_activation">Pending</MenuItem><MenuItem value="active">Active</MenuItem><MenuItem value="expired">Expired</MenuItem><MenuItem value="revoked">Revoked</MenuItem></Select>
                  </TableCell>
                  <TableCell>{l.renewalCount}</TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5 }}>
                      <IconButton size="small" title="Copy Token" onClick={() => { navigator.clipboard.writeText(l.licenceToken); }}>
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>
                      {l.status !== 'revoked' && (
                        <IconButton size="small" color="error" title="Revoke" onClick={() => handleRevoke(l._id, l.companyName)}>
                          <BlockIcon fontSize="small" />
                        </IconButton>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
              {licences.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    No licences generated yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Generate Licence Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Generate New Licence</DialogTitle>
        <DialogContent>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {success && step === 2 && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

          <Stepper activeStep={step} sx={{ my: 2 }}>
            <Step><StepLabel>Details</StepLabel></Step>
            <Step><StepLabel>OTP Verify</StepLabel></Step>
            <Step><StepLabel>Done</StepLabel></Step>
          </Stepper>

          {step === 0 && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField fullWidth label="Company Name *" value={form.companyName} onChange={handleFormChange('companyName')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Company Mobile *" value={form.mobileNumber} onChange={handleFormChange('mobileNumber')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Company Email *" type="email" value={form.email} onChange={handleFormChange('email')} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Admin Login Mobile *" value={form.adminMobile} onChange={handleFormChange('adminMobile')} helperText="User will log in with this mobile" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Admin Password *" type="password" value={form.adminPassword} onChange={handleFormChange('adminPassword')} helperText="User's initial login password" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Validity (Days) *" type="number" value={form.validityDays} onChange={handleFormChange('validityDays')} inputProps={{ min: 1 }} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth label="Amount Collected (₹)" type="number" value={form.amount} onChange={handleFormChange('amount')} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Notes" multiline rows={2} value={form.notes} onChange={handleFormChange('notes')} />
              </Grid>
            </Grid>
          )}

          {step === 1 && (
            <Box sx={{ mt: 2 }}>
              <Alert severity="info" sx={{ mb: 2 }}>OTP has been sent to the platform owner email.</Alert>
              <TextField fullWidth label="OTP" value={otp} onChange={e => setOtp(e.target.value)} autoFocus />
            </Box>
          )}

          {step === 2 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>Licence Token (copy and share with the user):</Typography>
              <Box sx={{ background: '#f5f5f5', p: 2, borderRadius: 1, wordBreak: 'break-all', fontSize: 12, fontFamily: 'monospace', border: '1px solid #e0e0e0', mb: 1 }}>
                {generatedToken}
              </Box>
              <Button startIcon={<ContentCopyIcon />} variant="outlined" onClick={handleCopy} sx={{ textTransform: 'none' }}>
                {copied ? 'Copied!' : 'Copy Token'}
              </Button>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog} sx={{ textTransform: 'none' }}>
            {step === 2 ? 'Close' : 'Cancel'}
          </Button>
          {step === 0 && (
            <Button variant="contained" onClick={handleRequestOtp} disabled={genLoading || !form.companyName || !form.email || !form.adminMobile || !form.adminPassword} sx={{ textTransform: 'none' }}>
              {genLoading ? <CircularProgress size={20} /> : 'Send OTP & Proceed'}
            </Button>
          )}
          {step === 1 && (
            <Button variant="contained" onClick={handleGenerate} disabled={genLoading || !otp} sx={{ textTransform: 'none' }}>
              {genLoading ? <CircularProgress size={20} /> : 'Generate Licence'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
