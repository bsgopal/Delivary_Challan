import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Divider,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import ReceiptIcon from '@mui/icons-material/Receipt';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BusinessIcon from '@mui/icons-material/Business';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import SettingsIcon from '@mui/icons-material/Settings';
import InventoryIcon from '@mui/icons-material/Inventory';
import VpnKeyIcon from '@mui/icons-material/VpnKey';

const DRAWER_WIDTH = 260;

const menuItems = [
  { label: 'Dashboard', icon: DashboardIcon, path: '/', section: 'main' },
  { label: 'Delivery Challan', icon: LocalShippingIcon, path: '/challans', section: 'operations' },
  { label: 'Create Challan', icon: LocalShippingIcon, path: '/create-challan', section: 'operations' },
  { label: 'Return Tracking', icon: AssignmentIcon, path: '/challan-returns', section: 'operations' },
  { label: 'Products', icon: InventoryIcon, path: '/products', section: 'operations' },
  { label: 'Packaging Categories', icon: QrCode2Icon, path: '/packaging-categories', section: 'operations' },
  { label: 'Quotations', icon: AssignmentIcon, path: '/quotations', section: 'finance' },
  { label: 'Billing', icon: ReceiptIcon, path: '/billings', section: 'finance' },
  { label: 'Vendors', icon: BusinessIcon, path: '/vendors', section: 'management' },
  { label: 'Reports', icon: AnalyticsIcon, path: '/reports', section: 'analytics' },
  { label: 'Settings', icon: SettingsIcon, path: '/settings', section: 'system' },
];

const platformOwnerMenuItems = [
  { label: 'Licence Management', icon: VpnKeyIcon, path: '/licence-management', section: 'platform' },
];

const sections = {
  main: 'Main',
  operations: 'Operations',
  finance: 'Finance',
  management: 'Management',
  analytics: 'Analytics',
  system: 'System',
  platform: 'Platform Owner',
};

function Sidebar({ open = true, onClose, companyName = 'Renic Garments ERP' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isPlatformOwner = localStorage.getItem('isPlatformOwner') === '1';

  const allItems = isPlatformOwner ? [...menuItems, ...platformOwnerMenuItems] : menuItems;

  const groupedItems = allItems.reduce((acc, item) => {
    if (!acc[item.section]) {
      acc[item.section] = [];
    }
    acc[item.section].push(item);
    return acc;
  }, {});

  const handleItemClick = (path) => {
    navigate(path);
    if (isMobile) {
      onClose?.();
    }
  };

  return (
    <Drawer
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
          backgroundColor: '#ffffff',
          color: '#1a1a1a',
          borderRight: '1px solid #e0e0e0',
          mt: 8,
          height: 'calc(100vh - 64px)',
          overflowY: 'auto',
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: '#f5f5f5',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#bdbdbd',
            borderRadius: '3px',
            '&:hover': {
              backgroundColor: '#9e9e9e',
            },
          },
        },
      }}
      variant={isMobile ? 'temporary' : 'permanent'}
      anchor="left"
      open={open}
      onClose={onClose}
    >
      <List sx={{ pt: 2, px: 1 }}>
        {Object.entries(groupedItems).map(([section, items]) => (
          <Box key={section}>
            {section !== 'main' && (
              <Typography
                variant="caption"
                sx={{
                  px: 2,
                  py: 1,
                  display: 'block',
                  fontWeight: 700,
                  color: '#999',
                  textTransform: 'uppercase',
                  fontSize: '0.7rem',
                  letterSpacing: '0.5px',
                  mt: section === 'main' ? 0 : 1.5,
                }}
              >
                {sections[section]}
              </Typography>
            )}

            {items.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <ListItem
                  button
                  key={item.path}
                  onClick={() => handleItemClick(item.path)}
                  sx={{
                    mb: 0.5,
                    mx: 1,
                    borderRadius: '8px',
                    backgroundColor: isActive ? '#e3f2fd' : 'transparent',
                    color: isActive ? '#1565c0' : '#666',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      backgroundColor: isActive ? '#e3f2fd' : '#f5f5f5',
                      color: isActive ? '#1565c0' : '#1a1a1a',
                    },
                    pl: 2,
                    pr: 1.5,
                    py: 1,
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: 'inherit',
                      minWidth: 40,
                      fontSize: '1.3rem',
                    }}
                  >
                    <Icon />
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{
                      variant: 'body2',
                      sx: {
                        fontWeight: isActive ? 600 : 500,
                        fontSize: '0.95rem',
                      },
                    }}
                  />
                </ListItem>
              );
            })}
          </Box>
        ))}
      </List>

      <Divider sx={{ my: 2, backgroundColor: '#e0e0e0' }} />

      <Box sx={{ p: 2, mt: 'auto' }}>
        <Typography variant="caption" sx={{ color: '#999', display: 'block', mb: 1 }}>
          {companyName} v1.0.0
        </Typography>
        <Typography variant="caption" sx={{ color: '#bdbdbd', fontSize: '0.75rem' }}>
          © 2024 All rights reserved
        </Typography>
      </Box>
    </Drawer>
  );
}

export default Sidebar;
