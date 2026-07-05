import React, { useState, useEffect, useCallback } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function LicenceExpiryBanner({ user, onLogout }) {
  const [licenceStatus, setLicenceStatus] = useState(null);
  const navigate = useNavigate();

  const isPlatformOwner = localStorage.getItem('isPlatformOwner') === '1';

  const checkLicence = useCallback(async () => {
    if (isPlatformOwner) return;
    try {
      const res = await api.get('/licence/status');
      setLicenceStatus(res.data);

      // Auto-logout if expired
      if (res.data.isExpired) {
        setTimeout(() => {
          onLogout();
          navigate('/login');
        }, 3000);
      }
    } catch (err) {
      // If 403 with LICENCE_EXPIRED the interceptor already handles logout
      if (err.response?.status !== 403) {
        console.error('Licence check failed:', err.message);
      }
    }
  }, [isPlatformOwner, onLogout, navigate]);

  useEffect(() => {
    checkLicence();
    // Check every 60 minutes
    const interval = setInterval(checkLicence, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [checkLicence]);

  if (isPlatformOwner || !licenceStatus) return null;

  if (licenceStatus.isExpired) {
    return (
      <Box sx={{ position: 'sticky', top: 0, zIndex: 9999 }}>
        <Alert severity="error" action={
          <Button color="inherit" size="small" onClick={() => { onLogout(); navigate('/login'); }}>
            Logout Now
          </Button>
        }>
          ⛔ Your licence has expired. You will be logged out in 3 seconds. Contact your administrator to renew.
        </Alert>
      </Box>
    );
  }

  if (licenceStatus.isExpiringSoon) {
    return (
      <Box sx={{ position: 'sticky', top: 0, zIndex: 9999 }}>
        <Alert severity="warning">
          ⚠️ Your licence expires in <strong>{licenceStatus.daysLeft} day(s)</strong> (on {new Date(licenceStatus.expiryDate).toLocaleDateString('en-IN')}). Please contact your administrator to renew.
        </Alert>
      </Box>
    );
  }

  return null;
}
