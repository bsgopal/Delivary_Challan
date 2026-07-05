import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  CircularProgress,
  Divider,
  Stack,
  Alert,
  AlertTitle,
  Chip,
} from '@mui/material';
import {
  PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingActionsIcon from '@mui/icons-material/PendingActions';
import BusinessIcon from '@mui/icons-material/Business';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AnalyticsIcon from '@mui/icons-material/Analytics';
import WarningIcon from '@mui/icons-material/Warning';
import api from '../utils/api';

const COLORS = ['#1565c0', '#f57c00', '#4caf50', '#9c27b0', '#e91e63'];

function EnhancedDashboard({ user, onLogout }) {
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, chartsRes] = await Promise.all([
        api.get(`/dashboard`),
        api.get(`/dashboard/charts`)
      ]);
      setStats(statsRes.data.stats);
      setCharts(chartsRes.data);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  const StatCard = ({ icon: Icon, title, value, color, onClick, trend }) => (
    <Card
      sx={{
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.3s ease',
        border: '1px solid #e0e0e0',
        '&:hover': onClick ? {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          borderColor: color,
        } : {},
      }}
      onClick={onClick}
    >
      <CardContent sx={{ p: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box sx={{ flex: 1 }}>
            <Typography
              variant="body2"
              sx={{
                color: '#666',
                fontWeight: 500,
                mb: 0.5,
                fontSize: '0.85rem',
              }}
            >
              {title}
            </Typography>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 700,
                color: color,
                mb: 0.5,
              }}
            >
              {value}
            </Typography>
            {trend && (
              <Typography
                variant="caption"
                sx={{
                  color: trend > 0 ? '#4caf50' : '#f44336',
                  fontWeight: 600,
                }}
              >
                {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% from last month
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '12px',
              backgroundColor: `${color}15`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon sx={{ fontSize: 28, color }} />
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box sx={{ pb: 4 }}>
      {/* Page Header */}
      <Box sx={{ mb: 4 }}>
        <Typography
          variant="h4"
          sx={{
            fontWeight: 700,
            color: '#1a1a1a',
            mb: 0.5,
          }}
        >
          Dashboard
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: '#666',
          }}
        >
          Welcome back, <strong>{user?.name}</strong>. Here's your delivery overview.
        </Typography>
      </Box>

      {/* Overdue Alerts */}
      {stats?.overdueCount > 0 && (
        <Alert 
          severity="error" 
          icon={<WarningIcon />}
          sx={{ mb: 3, borderRadius: '8px', cursor: 'pointer' }}
          onClick={() => navigate('/challan-returns')}
          action={
            <Button 
              color="inherit" 
              size="small" 
              onClick={(e) => { e.stopPropagation(); navigate('/challan-returns'); }}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              View Details
            </Button>
          }
        >
          <AlertTitle sx={{ fontWeight: 700 }}>Overdue Returns Alert!</AlertTitle>
          <strong>{stats.overdueCount} challan(s)</strong> are overdue for return. Please follow up with vendors immediately. Click a warning or specific challan to update.
          <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {stats.overdueChallans?.slice(0, 5).map((challan) => (
              <Chip 
                key={challan.id}
                label={`${challan.challanNumber} - ${challan.vendorName} (${challan.daysOverdue} days overdue)`}
                size="small"
                color="error"
                variant="outlined"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/challan-returns', { state: { editChallanId: challan.id } });
                }}
                sx={{ cursor: 'pointer', backgroundColor: '#fff5f5' }}
              />
            ))}
          </Box>
        </Alert>
      )}

      {stats?.nearDueCount > 0 && (
        <Alert 
          severity="warning" 
          icon={<WarningIcon />}
          sx={{ mb: 3, borderRadius: '8px', cursor: 'pointer' }}
          onClick={() => navigate('/challan-returns')}
          action={
            <Button 
              color="inherit" 
              size="small" 
              onClick={(e) => { e.stopPropagation(); navigate('/challan-returns'); }}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              View Details
            </Button>
          }
        >
          <AlertTitle sx={{ fontWeight: 700 }}>Near Due Returns</AlertTitle>
          <strong>{stats.nearDueCount} challan(s)</strong> are due for return within the next 3 days. Click a warning or specific challan to update.
          <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {stats.nearDueChallans?.slice(0, 5).map((challan) => (
              <Chip 
                key={challan.id}
                label={`${challan.challanNumber} - ${challan.vendorName} (${challan.daysLeft} days left)`}
                size="small"
                color="warning"
                variant="outlined"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('/challan-returns', { state: { editChallanId: challan.id } });
                }}
                sx={{ cursor: 'pointer', backgroundColor: '#fffdf5' }}
              />
            ))}
          </Box>
        </Alert>
      )}

      {/* Stats Grid */}
      <Grid container spacing={2.5} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={LocalShippingIcon}
            title="Total Challans"
            value={stats?.totalChallans || 0}
            color="#1565c0"
            onClick={() => navigate('/challans')}
            trend={12}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={PendingActionsIcon}
            title="Pending Deliveries"
            value={stats?.pendingDeliveries || 0}
            color="#f57c00"
            onClick={() => navigate('/challans?status=pending')}
            trend={-5}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={CheckCircleIcon}
            title="Delivered Orders"
            value={stats?.deliveredOrders || 0}
            color="#4caf50"
            onClick={() => navigate('/challans?status=delivered')}
            trend={18}
          />
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={BusinessIcon}
            title="Total Vendors"
            value={stats?.totalVendors || 0}
            color="#9c27b0"
            onClick={() => navigate('/vendors')}
          />
        </Grid>
      </Grid>

      {/* Charts Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {/* Monthly Delivery Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #e0e0e0', height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <AnalyticsIcon sx={{ color: '#1565c0' }} />
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color: '#1a1a1a',
                  }}
                >
                  Monthly Deliveries
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={charts?.monthlyChart || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="month" stroke="#999" />
                  <YAxis stroke="#999" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="#1565c0"
                    strokeWidth={3}
                    dot={{ fill: '#1565c0', r: 5 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Vendor-wise Delivery Chart */}
        <Grid item xs={12} md={6}>
          <Card sx={{ border: '1px solid #e0e0e0', height: '100%' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <BusinessIcon sx={{ color: '#f57c00' }} />
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color: '#1a1a1a',
                  }}
                >
                  Vendor Distribution
                </Typography>
              </Box>
              <Divider sx={{ mb: 2 }} />
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={charts?.vendorChart || []}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ vendorName, deliveries }) => `${vendorName}: ${deliveries}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="deliveries"
                  >
                    {(charts?.vendorChart || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Card sx={{ border: '1px solid #e0e0e0', mb: 4 }}>
        <CardContent>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: '#1a1a1a',
              mb: 2,
            }}
          >
            Quick Actions
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            sx={{ flexWrap: 'wrap' }}
          >
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/create-challan')}
              sx={{
                background: 'linear-gradient(135deg, #1565c0 0%, #0d47a1 100%)',
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Create Challan
            </Button>
            <Button
              variant="outlined"
              startIcon={<VisibilityIcon />}
              onClick={() => navigate('/challans')}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              View Challans
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/vendors')}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Manage Vendors
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/billings')}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Billings
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate('/reports')}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
              }}
            >
              Reports
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* System Info */}
      <Card sx={{ border: '1px solid #e0e0e0' }}>
        <CardContent>
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              color: '#1a1a1a',
              mb: 2,
            }}
          >
            System Information
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <Box>
                <Typography variant="body2" sx={{ color: '#666', mb: 0.5 }}>
                  Logged in as
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                  {user?.name}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Box>
                <Typography variant="body2" sx={{ color: '#666', mb: 0.5 }}>
                  Mobile Number
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                  {user?.mobileNumber}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Box>
                <Typography variant="body2" sx={{ color: '#666', mb: 0.5 }}>
                  Last Updated
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600, color: '#1a1a1a' }}>
                  {new Date().toLocaleString()}
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={6}>
              <Box>
                <Typography variant="body2" sx={{ color: '#666', mb: 0.5 }}>
                  System Status
                </Typography>
                <Typography
                  variant="body1"
                  sx={{
                    fontWeight: 600,
                    color: '#4caf50',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                  }}
                >
                  ✓ Online
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}

export default EnhancedDashboard;
