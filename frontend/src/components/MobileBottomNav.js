import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { BottomNavigation, BottomNavigationAction, Paper, useTheme, useMediaQuery } from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptIcon from '@mui/icons-material/Receipt';
import BusinessIcon from '@mui/icons-material/Business';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

const mainTabs = [
  { label: 'Dashboard', icon: DashboardIcon, path: '/' },
  { label: 'Challans', icon: LocalShippingIcon, path: '/challans' },
  { label: 'Billing', icon: ReceiptIcon, path: '/billings' },
  { label: 'Vendors', icon: BusinessIcon, path: '/vendors' },
  { label: 'More', icon: MoreHorizIcon, path: '/more' },
];

function MobileBottomNav({ onMoreClick }) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  if (!isMobile) return null;

  const getCurrentValue = () => {
    const currentTab = mainTabs.find(tab => tab.path === location.pathname);
    return currentTab ? mainTabs.indexOf(currentTab) : -1;
  };

  const handleChange = (event, newValue) => {
    const selectedTab = mainTabs[newValue];
    if (selectedTab.path === '/more') {
      onMoreClick?.();
    } else {
      navigate(selectedTab.path);
    }
  };

  return (
    <Paper
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        borderTop: '1px solid #e0e0e0',
      }}
      elevation={3}
    >
      <BottomNavigation
        value={getCurrentValue()}
        onChange={handleChange}
        sx={{
          height: 64,
          '& .MuiBottomNavigationAction-root': {
            minWidth: 'auto',
            padding: '6px 12px 8px',
            '&.Mui-selected': {
              color: '#1565c0',
            },
          },
          '& .MuiBottomNavigationAction-label': {
            fontSize: '0.75rem',
            fontWeight: 500,
            '&.Mui-selected': {
              fontSize: '0.75rem',
              fontWeight: 600,
            },
          },
        }}
      >
        {mainTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <BottomNavigationAction
              key={tab.path}
              label={tab.label}
              icon={<Icon />}
            />
          );
        })}
      </BottomNavigation>
    </Paper>
  );
}

export default MobileBottomNav;