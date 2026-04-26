import React, { useEffect, useMemo, useState } from 'react';
import {
  IndianRupee,
  Calendar,
  CreditCard,
  ArrowUpRight,
  Clock3,
  Loader2,
  TrendingUp,
  Star,
} from 'lucide-react';
import { getOwnerDashboard } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const formatCurrency = (value) => currencyFormatter.format(Number(value) || 0);

const formatRelativeTime = (value) => {
  if (!value) return 'Recently';

  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return 'Recently';

  const diffInMinutes = Math.max(0, Math.round((Date.now() - timestamp) / 60000));

  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

  const diffInHours = Math.round(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;

  const diffInDays = Math.round(diffInHours / 24);
  return `${diffInDays}d ago`;
};

const getServiceLabel = (appointment) => {
  if (appointment.services?.length) {
    return appointment.services.map((service) => service?.name).filter(Boolean).join(', ');
  }

  return 'Service details unavailable';
};

const Dashboard = () => {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    stats: {
      dailyEarnings: 0,
      monthlyEarnings: 0,
      totalEarnings: 0,
      totalBookings: 0,
      completedBookings: 0,
    },
    chart: [],
    recentAppointments: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      setIsLoading(true);
      setError('');

      try {
        const response = await getOwnerDashboard();
        setDashboardData(response.data);
      } catch (err) {
        setError(err || 'Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const stats = useMemo(() => ([
    {
      title: 'Daily Earnings',
      amount: formatCurrency(dashboardData.stats.dailyEarnings),
      icon: <IndianRupee className="stat-icon purple" />,
      subtitle: 'Completed bookings today',
    },
    {
      title: 'Monthly Earnings',
      amount: formatCurrency(dashboardData.stats.monthlyEarnings),
      icon: <Calendar className="stat-icon blue" />,
      subtitle: 'Completed bookings this month',
    },
    {
      title: 'Total Earnings',
      amount: formatCurrency(dashboardData.stats.totalEarnings),
      icon: <CreditCard className="stat-icon green" />,
      subtitle: `${dashboardData.stats.completedBookings} completed of ${dashboardData.stats.totalBookings} total bookings`,
    },
    {
      title: 'Average Rating',
      amount: dashboardData.stats.avgRating?.toFixed(1) || 'N/A',
      icon: <Star className="stat-icon gold" />,
      subtitle: `${dashboardData.stats.totalRatings || 0} total reviews`,
    },
  ]), [dashboardData.stats]);

  const maxChartValue = Math.max(...dashboardData.chart.map((item) => item.earnings), 0);

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>Dashboard Overview</h1>
          <p>
            Welcome back{user?.name ? `, ${user.name}` : ''}. Here&apos;s what&apos;s happening in your salons.
          </p>
        </div>
      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="stats-grid">
        {stats.map((stat) => (
          <div key={stat.title} className="premium-card stat-card">
            <div className="stat-header">
              <div className="icon-box">
                {stat.icon}
              </div>
              <div className="stat-badge positive neutral-badge">
                <ArrowUpRight size={14} />
                Live
              </div>
            </div>
            <div className="stat-body">
              <span className="stat-title">{stat.title}</span>
              <h2 className="stat-amount">{isLoading ? '...' : stat.amount}</h2>
              <span className="stat-subtitle">{stat.subtitle}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="dashboard-content-main">
        <div className="premium-card chart-placeholder">
          <div className="section-header">
            <div>
              <h3>Earning Trends</h3>
              <p>Last {dashboardData.chart.length || 0} earning days</p>
            </div>
          </div>

          {isLoading ? (
            <div className="dashboard-state">
              <Loader2 className="animate-spin" size={28} />
              <p>Loading earnings trend...</p>
            </div>
          ) : dashboardData.chart.length ? (
            <div className="mock-chart">
              <div className="chart-bars">
                {dashboardData.chart.map((item) => {
                  const height = maxChartValue ? Math.max((item.earnings / maxChartValue) * 100, 8) : 8;

                  return (
                    <div key={item.date} className="bar-wrapper" title={`${item.date}: ${formatCurrency(item.earnings)}`}>
                      <span className="bar-value">{formatCurrency(item.earnings)}</span>
                      <div className="bar" style={{ height: `${height}%` }}></div>
                      <span className="bar-label">
                        {new Date(item.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="dashboard-state">
              <TrendingUp size={28} />
              <p>No completed bookings yet, so there&apos;s no earnings trend to show.</p>
            </div>
          )}
        </div>

        <div className="premium-card recent-activity">
          <div className="section-header">
            <div>
              <h3>Recent Appointments</h3>
              <p>Latest bookings across your salons</p>
            </div>
          </div>

          {isLoading ? (
            <div className="dashboard-state compact">
              <Loader2 className="animate-spin" size={24} />
              <p>Loading recent appointments...</p>
            </div>
          ) : dashboardData.recentAppointments.length ? (
            <div className="activity-list">
              {dashboardData.recentAppointments.map((appointment) => (
                <div key={appointment._id} className="activity-item">
                  <div className="user-avatar">
                    <Clock3 size={16} />
                  </div>
                  <div className="activity-details">
                    <span className="user-name">{appointment.customer?.name || 'Walk-in Client'}</span>
                    <span className="service-name">{getServiceLabel(appointment)}</span>
                    <span className="activity-location">{appointment.saloon?.name || 'Salon not available'}</span>
                  </div>
                  <div className="activity-meta">
                    <span className="activity-price">{formatCurrency(appointment.amount)}</span>
                    <span className={`status-pill status-${appointment.status}`}>{appointment.status}</span>
                    <span className="activity-time">
                      {formatRelativeTime(appointment.bookedAt || appointment.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="dashboard-state compact">
              <Calendar size={24} />
              <p>No recent bookings found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
