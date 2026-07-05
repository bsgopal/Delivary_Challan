import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { SnackbarProvider } from './context/SnackbarContext';
import { SessionProvider } from './context/SessionContext';
import Layout from './components/Layout';
import LicenceExpiryBanner from './components/LicenceExpiryBanner';
import Login from './pages/Login';
import EnhancedDashboard from './pages/EnhancedDashboard';
import CreateChallan from './pages/CreateChallan';
import ChallanList from './pages/ChallanList';
import ChallanDetail from './pages/ChallanDetail';
import ChallanPrintPreview from './pages/ChallanPrintPreview';
import ChallanReturnTracking from './pages/ChallanReturnTracking';
import BillingList from './pages/BillingList';
import CreateBilling from './pages/CreateBilling';
import VendorManagement from './pages/VendorManagement';
import Reports from './pages/Reports';
import Quotations from './pages/Quotations';
import Products from './pages/Products';
import PackagingCategories from './pages/PackagingCategories';
import Settings from './pages/Settings';
import LicenceManagement from './pages/LicenceManagement';
import api from './utils/api';

const theme = createTheme({
  palette: {
    primary: { main: '#1565c0', light: '#42a5f5', dark: '#0d47a1' },
    secondary: { main: '#f57c00', light: '#ffb74d', dark: '#e65100' },
    background: { default: '#f8f9fa', paper: '#ffffff' },
    text: { primary: '#1a1a1a', secondary: '#666666' },
    divider: '#e0e0e0'
  },
  typography: {
    fontFamily: '"Segoe UI", "Roboto", "Oxygen", "Ubuntu", sans-serif',
    h1: { fontSize: '2.5rem', fontWeight: 700 },
    h2: { fontSize: '2rem', fontWeight: 700 },
    h3: { fontSize: '1.75rem', fontWeight: 600 },
    h4: { fontSize: '1.5rem', fontWeight: 600 },
    h5: { fontSize: '1.25rem', fontWeight: 600 },
    h6: { fontSize: '1rem', fontWeight: 600 },
    body1: { fontSize: '0.95rem', lineHeight: 1.6 },
    body2: { fontSize: '0.875rem', lineHeight: 1.5 }
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, borderRadius: '8px', padding: '8px 16px' },
        contained: {
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          '&:hover': { boxShadow: '0 4px 8px rgba(0,0,0,0.15)' }
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: { boxShadow: '0 2px 8px rgba(0,0,0,0.08)', borderRadius: '12px', border: '1px solid #e0e0e0' }
      }
    },
    MuiTextField: {
      styleOverrides: { root: { '& .MuiOutlinedInput-root': { borderRadius: '8px' } } }
    },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } }
  }
});

// Protected route wrapper
function ProtectedRoute({ user, children }) {
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem('user');
    const storedToken = localStorage.getItem('authToken');
    
    if (storedUser && storedToken) {
      try {
        return JSON.parse(storedUser);
      } catch (parseErr) {
        localStorage.removeItem('user');
        localStorage.removeItem('authToken');
      }
    }
    return null;
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const validateSession = async () => {
      if (user) {
        try {
          // Verify token validity in the background. 
          // The interceptor in api.js will handle global logout if this fails with 401/403.
          await api.get('/health', { timeout: 5000 });
        } catch (err) {
          console.warn('[App] Background session validation failed');
        }
      }
    };

    validateSession();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('authToken');
    localStorage.removeItem('loginTime');
    localStorage.removeItem('isPlatformOwner');
    localStorage.removeItem('companyName');
  };

  if (loading) return null;

  const isPlatformOwner = localStorage.getItem('isPlatformOwner') === '1';

  const withLayout = (Component, extraProps = {}) => (
    user ? (
      <>
        {!isPlatformOwner && <LicenceExpiryBanner user={user} onLogout={handleLogout} />}
        <Layout user={user} onLogout={handleLogout} isPlatformOwner={isPlatformOwner}>
          <Component user={user} onLogout={handleLogout} isPlatformOwner={isPlatformOwner} {...extraProps} />
        </Layout>
      </>
    ) : <Navigate to="/login" replace />
  );

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider>
        <SessionProvider onSessionExpire={handleLogout}>
          <Router>
            <Routes>
              <Route path="/login" element={<Login setUser={setUser} />} />
              <Route path="/" element={withLayout(EnhancedDashboard)} />
              <Route path="/create-challan" element={withLayout(CreateChallan)} />
              <Route path="/challans" element={withLayout(ChallanList)} />
              <Route path="/challan/:challanId" element={withLayout(ChallanDetail)} />
              <Route path="/challan-print/:challanId" element={withLayout(ChallanPrintPreview)} />
              <Route path="/challan-returns" element={withLayout(ChallanReturnTracking)} />
              <Route path="/billings" element={withLayout(BillingList)} />
              <Route path="/create-billing" element={withLayout(CreateBilling)} />
              <Route path="/vendors" element={withLayout(VendorManagement)} />
              <Route path="/reports" element={withLayout(Reports)} />
              <Route path="/quotations" element={withLayout(Quotations)} />
              <Route path="/products" element={withLayout(Products)} />
              <Route path="/packaging-categories" element={withLayout(PackagingCategories)} />
              <Route path="/settings" element={withLayout(Settings)} />
              {/* Platform owner only */}
              <Route path="/licence-management" element={
                user && isPlatformOwner ? withLayout(LicenceManagement) : <Navigate to="/" replace />
              } />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </SessionProvider>
      </SnackbarProvider>
    </ThemeProvider>
  );
}

export default App;
