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
import ActivateLicense from './pages/ActivateLicense';
import StockManagement from './pages/StockManagement';
import api from './utils/api';

const theme = createTheme({
  palette: {
    primary: { main: '#131921', light: '#232f3e', dark: '#0f141a' },
    secondary: { main: '#f0c14b', light: '#febd69', dark: '#a88734' },
    background: { default: '#eaedd9', paper: '#ffffff' },
    text: { primary: '#0f1111', secondary: '#565959' },
    divider: '#d5d9d9',
    success: { main: '#007600', light: '#f2f8f2' },
    warning: { main: '#b12704', light: '#fcf3f2' },
    error: { main: '#c40000', light: '#fdf0f0' },
    info: { main: '#007185', light: '#f2f9fa' }
  },
  typography: {
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Roboto", sans-serif',
    h1: { fontSize: '1.6rem', fontWeight: 800, color: '#0f1111' },
    h2: { fontSize: '1.35rem', fontWeight: 800, color: '#0f1111' },
    h3: { fontSize: '1.15rem', fontWeight: 800, color: '#0f1111' },
    h4: { fontSize: '1.05rem', fontWeight: 800, color: '#0f1111' },
    h5: { fontSize: '0.95rem', fontWeight: 800, color: '#0f1111' },
    h6: { fontSize: '0.875rem', fontWeight: 800, color: '#0f1111' },
    body1: { fontSize: '0.85rem', lineHeight: 1.4, color: '#0f1111' },
    body2: { fontSize: '0.8rem', lineHeight: 1.35, color: '#565959' },
    button: { textTransform: 'none', fontWeight: 700 }
  },
  shape: { borderRadius: 4 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 700,
          borderRadius: '4px',
          padding: '4px 12px',
          fontSize: '0.8rem',
          height: '32px'
        },
        containedSecondary: {
          backgroundColor: '#f0c14b',
          color: '#111111',
          border: '1px solid #a88734',
          boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset',
          '&:hover': { backgroundColor: '#f4d078', borderColor: '#a88734' }
        },
        containedPrimary: {
          backgroundColor: '#131921',
          color: '#ffffff',
          '&:hover': { backgroundColor: '#232f3e' }
        }
      }
    },
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 1px 2px rgba(15,17,17,0.15)',
          borderRadius: '4px',
          border: '1px solid #d5d9d9',
          backgroundColor: '#ffffff'
        }
      }
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: '#f3f3f3',
          color: '#0f1111',
          fontWeight: 800,
          fontSize: '0.75rem',
          letterSpacing: '0.3px',
          textTransform: 'uppercase',
          padding: '6px 10px',
          borderBottom: '2px solid #d5d9d9'
        },
        body: {
          fontSize: '0.8125rem',
          color: '#0f1111',
          padding: '6px 10px',
          borderBottom: '1px solid #e7e7e7'
        }
      }
    },
    MuiTextField: {
      styleOverrides: { root: { '& .MuiOutlinedInput-root': { borderRadius: '4px' } } }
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
              <Route path="/activate-license" element={<ActivateLicense />} />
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
              <Route path="/stock-management" element={withLayout(StockManagement)} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Router>
        </SessionProvider>
      </SnackbarProvider>
    </ThemeProvider>
  );
}

export default App;
