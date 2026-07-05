import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Box, AppBar, Toolbar, Typography, IconButton, Menu, MenuItem, Avatar, Divider, useMediaQuery, useTheme, Breadcrumbs, Link, Drawer, List, ListItem, ListItemIcon, ListItemText } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import LogoutIcon from '@mui/icons-material/Logout';
import SettingsIcon from '@mui/icons-material/Settings';
import HomeIcon from '@mui/icons-material/Home';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import AddIcon from '@mui/icons-material/Add';
import AssignmentIcon from '@mui/icons-material/Assignment';
import InventoryIcon from '@mui/icons-material/Inventory';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import CloseIcon from '@mui/icons-material/Close';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import Sidebar from './Sidebar';
import MobileBottomNav from './MobileBottomNav';
import MobileFAB from './MobileFAB';
import api from '../utils/api';

const DRAWER_WIDTH = 260;

function Layout({ children, user, onLogout, isPlatformOwner }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [companyName, setCompanyName] = useState(localStorage.getItem('companyName') || 'Renic Garments ERP');

  useEffect(() => {
    const fetchCompanyName = async () => {
      try {
        const response = await api.get('/settings');
        if (response.data.success && response.data.settings?.companyInfo?.name) {
          const name = response.data.settings.companyInfo.name;
          setCompanyName(name);
          localStorage.setItem('companyName', name);
        }
      } catch (err) {
        console.error('Failed to fetch company name:', err);
      }
    };
    fetchCompanyName();
    const handleStorage = () => setCompanyName(localStorage.getItem('companyName') || 'Renic Garments ERP');
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Define page titles and navigation structure
  const pageInfo = {
    '/': { title: 'Dashboard', showBack: false },
    '/create-challan': { title: 'Create Challan', showBack: true, parent: '/challans' },
    '/challans': { title: 'Delivery Challans', showBack: false },
    '/challan-returns': { title: 'Return Tracking', showBack: false },
    '/products': { title: 'Products', showBack: false },
    '/packaging-categories': { title: 'Categories', showBack: false },
    '/quotations': { title: 'Quotations', showBack: false },
    '/billings': { title: 'Billing', showBack: false },
    '/create-billing': { title: 'Create Invoice', showBack: true, parent: '/billings' },
    '/vendors': { title: 'Vendors', showBack: false },
    '/reports': { title: 'Reports', showBack: false },
    '/settings': { title: 'Settings', showBack: false },
  };

  const getPageInfo = () => {
    if (pageInfo[location.pathname]) return pageInfo[location.pathname];
    if (location.pathname.startsWith('/challan-print/')) return { title: 'Print Preview', showBack: true, parent: '/challans' };
    if (location.pathname.startsWith('/challan/')) return { title: 'Challan Details', showBack: true, parent: '/challans' };
    return { title: companyName, showBack: true, parent: -1 };
  };
  const currentPage = getPageInfo();

  // More menu items for mobile
  const moreMenuItems = [
    { label: 'Create Challan', icon: AddIcon, path: '/create-challan' },
    { label: 'Return Tracking', icon: AssignmentIcon, path: '/challan-returns' },
    { label: 'Products', icon: InventoryIcon, path: '/products' },
    { label: 'Categories', icon: QrCode2Icon, path: '/packaging-categories' },
    { label: 'Quotations', icon: AssignmentIcon, path: '/quotations' },
    { label: 'Reports', icon: AnalyticsIcon, path: '/reports' },
    { label: 'Settings', icon: SettingsIcon, path: '/settings' },
    ...(isPlatformOwner ? [{ label: 'Licence Management', icon: VpnKeyIcon, path: '/licence-management' }] : []),
  ];

  // Generate breadcrumbs
  const generateBreadcrumbs = () => {
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const breadcrumbs = [{ label: 'Home', path: '/' }];
    
    let currentPath = '';
    pathSegments.forEach(segment => {
      currentPath += `/${segment}`;
      const info = pageInfo[currentPath];
      if (info) {
        breadcrumbs.push({ label: info.title, path: currentPath });
      }
    });
    
    return breadcrumbs;
  };

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleMenuClose();
    onLogout();
  };

  const handleSidebarToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleBackNavigation = () => {
    if (currentPage.parent) {
      navigate(currentPage.parent);
    } else {
      navigate(-1); // Go back in history
    }
  };

  const handleMoreMenuOpen = () => {
    setMoreMenuOpen(true);
  };

  const handleMoreMenuClose = () => {
    setMoreMenuOpen(false);
  };

  const handleMoreMenuItemClick = (path) => {
    navigate(path);
    setMoreMenuOpen(false);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#f8f9fa' }}>
      {/* Top Navigation Bar */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: '#ffffff',
          color: '#1a1a1a',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between', px: 2, minHeight: { xs: 56, sm: 64 } }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
            {isMobile ? (
              // Mobile: Show back button or menu button
              currentPage.showBack ? (
                <IconButton
                  color="inherit"
                  onClick={handleBackNavigation}
                  sx={{ color: '#1a1a1a', mr: 1 }}
                >
                  <ArrowBackIcon />
                </IconButton>
              ) : (
                <IconButton
                  color="inherit"
                  onClick={handleSidebarToggle}
                  sx={{ color: '#1a1a1a', mr: 1 }}
                >
                  <MenuIcon />
                </IconButton>
              )
            ) : null}
            
            {isMobile ? (
              // Mobile: Show current page title
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 600,
                  color: '#1a1a1a',
                  fontSize: '1.1rem',
                  flex: 1,
                  textAlign: currentPage.showBack ? 'left' : 'center',
                }}
              >
                {currentPage.title}
              </Typography>
            ) : (
              // Desktop: Show app name
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color: '#1565c0',
                  fontSize: '1.3rem',
                  letterSpacing: '-0.5px',
                }}
              >
                📦 {companyName || 'Renic Garments ERP'}
              </Typography>
            )}
          </Box>

          {/* User Profile Menu */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              onClick={handleMenuOpen}
              sx={{
                p: 0.5,
                '&:hover': { backgroundColor: '#f0f0f0' },
                borderRadius: '50%',
              }}
            >
              <Avatar
                sx={{
                  width: 36,
                  height: 36,
                  backgroundColor: '#1565c0',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                }}
              >
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Avatar>
            </IconButton>
          </Box>

          {/* User Menu Dropdown */}
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{
              sx: {
                mt: 1,
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
                borderRadius: '8px',
                minWidth: '200px',
              },
            }}
          >
            <MenuItem disabled sx={{ py: 1.5 }}>
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                  {user?.name || 'User'}
                </Typography>
                <Typography variant="caption" sx={{ color: '#666' }}>
                  {user?.mobile || 'Mobile'}
                </Typography>
              </Box>
            </MenuItem>
            <Divider sx={{ my: 0.5 }} />
            <MenuItem onClick={handleMenuClose} sx={{ gap: 1.5 }}>
              <SettingsIcon sx={{ fontSize: '1.2rem', color: '#666' }} />
              <Typography variant="body2">Settings</Typography>
            </MenuItem>
            <Divider sx={{ my: 0.5 }} />
            <MenuItem onClick={handleLogout} sx={{ gap: 1.5, color: '#d32f2f' }}>
              <LogoutIcon sx={{ fontSize: '1.2rem' }} />
              <Typography variant="body2">Logout</Typography>
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Sidebar open={isMobile ? sidebarOpen : true} onClose={() => setSidebarOpen(false)} companyName={companyName} />

      {/* Main Content */}
      <Box
        sx={{
          flexGrow: 1,
          width: isMobile ? '100%' : `calc(100% - ${DRAWER_WIDTH}px)`,
          mt: 8,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 'calc(100vh - 64px)',
        }}
      >
        {/* Desktop Breadcrumbs */}
        {!isMobile && location.pathname !== '/' && (
          <Box sx={{ px: { xs: 2, sm: 3, md: 4 }, py: 2, backgroundColor: '#ffffff', borderBottom: '1px solid #e0e0e0' }}>
            <Breadcrumbs
              separator={<NavigateNextIcon fontSize="small" />}
              sx={{ fontSize: '0.875rem' }}
            >
              {generateBreadcrumbs().map((crumb, index, array) => (
                index === array.length - 1 ? (
                  <Typography key={crumb.path} color="text.primary" sx={{ fontWeight: 600, fontSize: '0.875rem' }}>
                    {crumb.label}
                  </Typography>
                ) : (
                  <Link
                    key={crumb.path}
                    underline="hover"
                    color="inherit"
                    onClick={() => navigate(crumb.path)}
                    sx={{ cursor: 'pointer', fontSize: '0.875rem', '&:hover': { color: '#1565c0' } }}
                  >
                    {index === 0 ? <HomeIcon sx={{ fontSize: '1rem', mr: 0.5, verticalAlign: 'middle' }} /> : null}
                    {crumb.label}
                  </Link>
                )
              ))}
            </Breadcrumbs>
          </Box>
        )}

        {/* Page Content */}
        <Box
          sx={{
            flex: 1,
            p: { xs: 2, sm: 3, md: 4 },
            backgroundColor: '#f8f9fa',
            pb: isMobile ? 10 : { xs: 2, sm: 3, md: 4 }, // Extra bottom padding for mobile bottom nav
          }}
        >
          {children}
        </Box>

        {/* Mobile Bottom Navigation */}
        <MobileBottomNav onMoreClick={handleMoreMenuOpen} />
        <MobileFAB />

        {/* Mobile More Menu Drawer */}
        <Drawer
          anchor="bottom"
          open={moreMenuOpen}
          onClose={handleMoreMenuClose}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px',
              maxHeight: '70vh',
            },
          }}
        >
          <Box sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                More Options
              </Typography>
              <IconButton onClick={handleMoreMenuClose} size="small">
                <CloseIcon />
              </IconButton>
            </Box>
            <List sx={{ pt: 0 }}>
              {moreMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <ListItem
                    button
                    key={item.path}
                    onClick={() => handleMoreMenuItemClick(item.path)}
                    sx={{
                      borderRadius: '8px',
                      mb: 0.5,
                      '&:hover': { backgroundColor: '#f5f5f5' },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>
                      <Icon sx={{ color: '#1565c0' }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{
                        variant: 'body2',
                        sx: { fontWeight: 500 },
                      }}
                    />
                  </ListItem>
                );
              })}
            </List>
          </Box>
        </Drawer>
      </Box>
    </Box>
  );
}

export default Layout;
