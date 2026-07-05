import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { SpeedDial, SpeedDialAction, useTheme, useMediaQuery } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptIcon from '@mui/icons-material/Receipt';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BusinessIcon from '@mui/icons-material/Business';
import InventoryIcon from '@mui/icons-material/Inventory';

function MobileFAB() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (!isMobile) return null;

  // Define quick actions based on current page
  const getQuickActions = () => {
    const currentPath = location.pathname;
    
    // Common actions available on most pages
    const commonActions = [
      { icon: <LocalShippingIcon />, name: 'Create Challan', path: '/create-challan' },
      { icon: <ReceiptIcon />, name: 'Create Invoice', path: '/create-billing' },
    ];

    // Page-specific actions
    const pageActions = {
      '/challans': [
        { icon: <LocalShippingIcon />, name: 'New Challan', path: '/create-challan' },
        { icon: <AssignmentIcon />, name: 'Track Returns', path: '/challan-returns' },
      ],
      '/billings': [
        { icon: <ReceiptIcon />, name: 'New Invoice', path: '/create-billing' },
        { icon: <AssignmentIcon />, name: 'Quotations', path: '/quotations' },
      ],
      '/vendors': [
        { icon: <BusinessIcon />, name: 'Add Vendor', path: '/vendors' },
        { icon: <LocalShippingIcon />, name: 'New Challan', path: '/create-challan' },
      ],
      '/products': [
        { icon: <InventoryIcon />, name: 'Add Product', path: '/products' },
        { icon: <LocalShippingIcon />, name: 'New Challan', path: '/create-challan' },
      ],
    };

    return pageActions[currentPath] || commonActions;
  };

  const actions = getQuickActions();

  // Don't show FAB on create/edit pages
  const hideOnPages = ['/create-challan', '/create-billing'];
  if (hideOnPages.includes(location.pathname)) {
    return null;
  }

  const handleActionClick = (path) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <SpeedDial
      ariaLabel="Quick Actions"
      sx={{
        position: 'fixed',
        bottom: 80, // Above bottom navigation
        right: 16,
        '& .MuiFab-primary': {
          backgroundColor: '#1565c0',
          '&:hover': {
            backgroundColor: '#0d47a1',
          },
        },
      }}
      icon={<AddIcon />}
      onClose={() => setOpen(false)}
      onOpen={() => setOpen(true)}
      open={open}
    >
      {actions.map((action) => (
        <SpeedDialAction
          key={action.name}
          icon={action.icon}
          tooltipTitle={action.name}
          onClick={() => handleActionClick(action.path)}
          sx={{
            '& .MuiSpeedDialAction-fab': {
              backgroundColor: '#ffffff',
              color: '#1565c0',
              '&:hover': {
                backgroundColor: '#f5f5f5',
              },
            },
          }}
        />
      ))}
    </SpeedDial>
  );
}

export default MobileFAB;