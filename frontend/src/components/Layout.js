import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box, AppBar, Toolbar, Typography, IconButton, Menu, MenuItem,
  Avatar, Divider, useMediaQuery, useTheme, Breadcrumbs, Link,
  Drawer, List, ListItem, ListItemIcon, ListItemText, Tooltip
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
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

function Layout({ children, user, onLogout, isPlatformOwner }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('sidebarCollapsed') === 'true';
  });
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

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebarCollapsed', String(next));
      return next;
    });
  };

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

  const moreMenuItems = [
    { label: 'Create Challan', icon: AddIcon, path: '/create-challan' },
    { label: 'Return Tracking', icon: AssignmentIcon, path: '/challan-returns' },
    { label: 'Products', icon: InventoryIcon, path: '/products' },
    { label: 'Categories', icon: QrCode2Icon, path: '/packaging-categories' },
    { label: 'Reports', icon: AnalyticsIcon, path: '/reports' },
    { label: 'Settings', icon: SettingsIcon, path: '/settings' },
  ];

  if (isPlatformOwner) {
    moreMenuItems.push({ label: 'Licence Management', icon: VpnKeyIcon, path: '/licence-management' });
  }

  const handleMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);
  const handleLogout = () => { handleMenuClose(); onLogout(); };
  const handleSidebarToggle = () => setSidebarOpen(!sidebarOpen);
  const handleBackNavigation = () => {
    if (currentPage.parent === -1) navigate(-1);
    else if (currentPage.parent) navigate(currentPage.parent);
    else navigate('/');
  };

  const generateBreadcrumbs = () => {
    const crumbs = [{ label: 'Home', path: '/' }];
    if (location.pathname === '/') return crumbs;
    if (currentPage.parent && currentPage.parent !== -1) {
      const parentInfo = pageInfo[currentPage.parent];
      if (parentInfo) crumbs.push({ label: parentInfo.title, path: currentPage.parent });
    }
    crumbs.push({ label: currentPage.title, path: location.pathname });
    return crumbs;
  };

  const handleMoreMenuOpen = () => setMoreMenuOpen(true);
  const handleMoreMenuClose = () => setMoreMenuOpen(false);
  const handleMoreMenuItemClick = (path) => { navigate(path); setMoreMenuOpen(false); };

  const currentDrawerWidth = sidebarCollapsed ? 60 : 220;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: '#eaedd9' }}>
      {/* Dark Amazon Navy Navigation Shellbar */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          backgroundColor: '#131921',
          color: '#ffffff',
          boxShadow: '0 2px 4px rgba(0,0,0,0.25)',
          borderBottom: '2px solid #febd69',
        }}
      >
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between', px: 2, minHeight: '48px !important' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flex: 1 }}>
            {isMobile ? (
              currentPage.showBack ? (
                <IconButton color="inherit" onClick={handleBackNavigation} size="small" sx={{ color: '#ffffff' }}>
                  <ArrowBackIcon fontSize="small" />
                </IconButton>
              ) : (
                <IconButton color="inherit" onClick={handleSidebarToggle} size="small" sx={{ color: '#ffffff' }}>
                  <MenuIcon fontSize="small" />
                </IconButton>
              )
            ) : (
              // Desktop: Collapse / Expand Menu Button
              <Tooltip title={sidebarCollapsed ? "Expand Menu" : "Collapse Menu"}>
                <IconButton
                  onClick={toggleSidebarCollapse}
                  size="small"
                  sx={{
                    color: '#ffffff',
                    backgroundColor: '#232f3e',
                    border: '1px solid #37475a',
                    borderRadius: '4px',
                    mr: 1,
                    '&:hover': { backgroundColor: '#37475a' }
                  }}
                >
                  {sidebarCollapsed ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
                </IconButton>
              </Tooltip>
            )}
            
            {!isMobile && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  component="img"
                  src={process.env.PUBLIC_URL + '/icon.png'}
                  alt="Logo"
                  sx={{ width: 24, height: 24, objectFit: 'contain', borderRadius: '3px', backgroundColor: '#ffffff', p: 0.2 }}
                />
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 800,
                    color: '#ffffff',
                    fontSize: '1.05rem',
                    letterSpacing: '-0.2px',
                  }}
                >
                  {companyName || 'Renic Garments ERP'}
                </Typography>
                <Box sx={{ backgroundColor: '#febd69', px: 0.8, py: 0.1, borderRadius: '3px', fontSize: '0.65rem', fontWeight: 800, color: '#111111', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  RENIC ENTERPRISE ERP
                </Box>
              </Box>
            )}
          </Box>

          {/* User Profile Menu */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton onClick={handleMenuOpen} size="small" sx={{ p: 0.5 }}>
              <Avatar sx={{ width: 28, height: 28, backgroundColor: '#febd69', color: '#111111', fontSize: '0.8rem', fontWeight: 800 }}>
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </Avatar>
            </IconButton>
          </Box>

          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{ sx: { minWidth: 180, mt: 1, boxShadow: '0 2px 10px rgba(0,0,0,0.15)', borderRadius: '4px' } }}
          >
            <Box sx={{ px: 2, py: 1, backgroundColor: '#f3f3f3', borderBottom: '1px solid #d5d9d9' }}>
              <Typography variant="body2" sx={{ fontWeight: 800, color: '#0f1111' }}>{user?.name || 'User'}</Typography>
              <Typography variant="caption" sx={{ color: '#565959' }}>{user?.mobile || user?.email || ''}</Typography>
            </Box>
            <MenuItem onClick={() => { handleMenuClose(); navigate('/settings'); }} sx={{ gap: 1, py: 1 }}>
              <SettingsIcon fontSize="small" sx={{ color: '#565959' }} />
              <Typography variant="body2" sx={{ color: '#0f1111' }}>Settings</Typography>
            </MenuItem>
            <Divider sx={{ my: 0.5 }} />
            <MenuItem onClick={handleLogout} sx={{ gap: 1, py: 1, color: '#c40000' }}>
              <LogoutIcon fontSize="small" />
              <Typography variant="body2">Logout</Typography>
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Sidebar
        open={isMobile ? sidebarOpen : true}
        onClose={() => setSidebarOpen(false)}
        collapsed={!isMobile && sidebarCollapsed}
        companyName={companyName}
      />

      {/* Main Content */}
      <Box
        sx={{
          flexGrow: 1,
          width: isMobile ? '100%' : `calc(100% - ${currentDrawerWidth}px)`,
          mt: '48px',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 'calc(100vh - 48px)',
          transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      >
        {/* Desktop Breadcrumbs */}
        {!isMobile && location.pathname !== '/' && (
          <Box sx={{ px: 2, py: 0.8, backgroundColor: '#ffffff', borderBottom: '1px solid #d5d9d9' }}>
            <Breadcrumbs separator={<NavigateNextIcon fontSize="small" />} sx={{ fontSize: '0.8rem' }}>
              {generateBreadcrumbs().map((crumb, index, array) => (
                index === array.length - 1 ? (
                  <Typography key={crumb.path} sx={{ fontWeight: 800, fontSize: '0.8rem', color: '#0f1111' }}>
                    {crumb.label}
                  </Typography>
                ) : (
                  <Link
                    key={crumb.path}
                    underline="hover"
                    color="inherit"
                    onClick={() => navigate(crumb.path)}
                    sx={{ cursor: 'pointer', fontSize: '0.8rem', color: '#007185', '&:hover': { color: '#004f5d' } }}
                  >
                    {index === 0 ? <HomeIcon sx={{ fontSize: '0.9rem', mr: 0.5, verticalAlign: 'middle' }} /> : null}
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
            p: 2,
            backgroundColor: '#eaedd9',
            pb: isMobile ? 8 : 2,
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
          sx={{ display: { xs: 'block', md: 'none' } }}
        >
          <Box sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#0f1111' }}>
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
                    sx={{ borderRadius: '4px', mb: 0.5 }}
                  >
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <Icon sx={{ color: '#007185' }} />
                    </ListItemIcon>
                    <ListItemText primary={item.label} primaryTypographyProps={{ sx: { color: '#0f1111', fontWeight: 600 } }} />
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
