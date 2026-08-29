import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Drawer, List, ListItem, ListItemIcon, ListItemText,
  Box, Typography, useTheme, useMediaQuery, Tooltip
} from '@mui/material';
import DashboardIcon          from '@mui/icons-material/Dashboard';
import LocalShippingIcon     from '@mui/icons-material/LocalShipping';
import QrCode2Icon           from '@mui/icons-material/QrCode2';
import ReceiptIcon            from '@mui/icons-material/Receipt';
import AssignmentIcon         from '@mui/icons-material/Assignment';
import BusinessIcon           from '@mui/icons-material/Business';
import AnalyticsIcon          from '@mui/icons-material/Analytics';
import SettingsIcon           from '@mui/icons-material/Settings';
import InventoryIcon          from '@mui/icons-material/Inventory';
import Inventory2Icon         from '@mui/icons-material/Inventory2';
import VpnKeyIcon             from '@mui/icons-material/VpnKey';

const menuItems = [
  { label: 'Dashboard', icon: DashboardIcon, path: '/', section: 'main' },
  { label: 'Delivery Challan', icon: LocalShippingIcon, path: '/challans', section: 'operations' },
  { label: 'Create Challan', icon: LocalShippingIcon, path: '/create-challan', section: 'operations' },
  { label: 'Return Tracking', icon: AssignmentIcon, path: '/challan-returns', section: 'operations' },
  { label: 'Stock Management', icon: Inventory2Icon, path: '/stock-management', section: 'operations' },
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
  platform: 'Admin Management',
};

function Sidebar({ open = true, onClose, collapsed = false, companyName = 'Renic Garments ERP' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isPlatformOwner = localStorage.getItem('isPlatformOwner') === '1';

  const currentWidth = collapsed ? 60 : 220;
  const allItems = isPlatformOwner ? [...menuItems, ...platformOwnerMenuItems] : menuItems;

  const groupedItems = allItems.reduce((acc, item) => {
    if (!acc[item.section]) acc[item.section] = [];
    acc[item.section].push(item);
    return acc;
  }, {});

  const handleItemClick = (path) => {
    navigate(path);
    if (isMobile) onClose?.();
  };

  return (
    <Drawer
      sx={{
        width: currentWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: currentWidth,
          boxSizing: 'border-box',
          backgroundColor: '#232f3e',
          color: '#ffffff',
          borderRight: '1px solid #131921',
          mt: '48px',
          height: 'calc(100vh - 48px)',
          overflowY: 'auto',
          transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&::-webkit-scrollbar': { width: '4px' },
          '&::-webkit-scrollbar-thumb': { backgroundColor: '#37475a', borderRadius: '2px' },
        },
      }}
      variant={isMobile ? 'temporary' : 'permanent'}
      anchor="left"
      open={open}
      onClose={onClose}
    >
      <List sx={{ pt: 1, px: collapsed ? 0.5 : 1 }}>
        {Object.entries(groupedItems).map(([section, items]) => (
          <Box key={section} sx={{ mb: 1 }}>
            {!collapsed && (
              <Typography
                variant="caption"
                sx={{
                  px: 1.5, py: 0.5, display: 'block',
                  color: '#aab7c4', fontWeight: 800,
                  fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.5px'
                }}
              >
                {sections[section]}
              </Typography>
            )}

            {items.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              const listItemContent = (
                <ListItem
                  button
                  key={item.path}
                  onClick={() => handleItemClick(item.path)}
                  sx={{
                    mb: 0.3,
                    borderRadius: '4px',
                    backgroundColor: isActive ? '#febd69' : 'transparent',
                    color: isActive ? '#111111' : '#ffffff',
                    transition: 'all 0.15s ease',
                    '&:hover': {
                      backgroundColor: isActive ? '#f4d078' : '#37475a',
                      color: isActive ? '#111111' : '#ffffff',
                    },
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    px: collapsed ? 1 : 1.2,
                    py: 0.6,
                  }}
                >
                  <ListItemIcon
                    sx={{
                      color: 'inherit',
                      minWidth: collapsed ? 0 : 30,
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                    }}
                  >
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  {!collapsed && (
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{
                        variant: 'body2',
                        sx: {
                          fontWeight: isActive ? 800 : 600,
                          fontSize: '0.8125rem',
                          color: 'inherit',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        },
                      }}
                    />
                  )}
                </ListItem>
              );

              return collapsed ? (
                <Tooltip key={item.path} title={item.label} placement="right" arrow>
                  {listItemContent}
                </Tooltip>
              ) : (
                listItemContent
              );
            })}
          </Box>
        ))}
      </List>
    </Drawer>
  );
}

export default Sidebar;
