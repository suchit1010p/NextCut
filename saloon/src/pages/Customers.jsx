import React, { useState, useEffect } from 'react';
import { Users, Calendar, Search, Filter, Loader2, User, Phone, Mail, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { getOwnerBookings } from '../services/authService';
import './Customers.css';

const CustomersPage = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedDay, setExpandedDay] = useState(null);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const response = await getOwnerBookings();
      setBookings(response.data.bookings);
      setFilteredBookings(response.data.bookings);
    } catch (err) {
      setError('Failed to fetch customer data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  useEffect(() => {
    let result = bookings;

    if (dateRange.start) {
      result = result.filter(b => b.booked_at >= dateRange.start);
    }
    if (dateRange.end) {
      result = result.filter(b => b.booked_at <= dateRange.end);
    }

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(b =>
        b.customer_id?.name?.toLowerCase().includes(term) ||
        b.customer_id?.email?.toLowerCase().includes(term) ||
        b.customer_id?.phone?.includes(term)
      );
    }

    setFilteredBookings(result);
  }, [dateRange, searchTerm, bookings]);

  // Group by day
  const groupedByDay = filteredBookings.reduce((acc, booking) => {
    const day = booking.booked_at || new Date(booking.createdAt).toISOString().split('T')[0];
    if (!acc[day]) acc[day] = [];
    acc[day].push(booking);
    return acc;
  }, {});

  const sortedDays = Object.keys(groupedByDay).sort((a, b) => new Date(b) - new Date(a));

  if (isLoading && bookings.length === 0) {
    return (
      <div className="loading-screen">
        <Loader2 className="animate-spin" size={40} />
        <p>Loading customer history...</p>
      </div>
    );
  }

  return (
    <div className="customers-page dashboard-container">
      <header className="page-header">
        <div>
          <h1>Customer History</h1>
          <p>Track your clients and their booking patterns</p>
        </div>
      </header>

      <div className="filters-bar glass-card">
        <div className="filter-group search">
          <Search size={18} className="filter-icon" />
          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-group date">
          <div className="date-inputs">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            />
            <span>to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            />
          </div>
        </div>

        {(dateRange.start || dateRange.end || searchTerm) && (
          <button className="clear-filters" onClick={() => { setDateRange({ start: '', end: '' }); setSearchTerm(''); }}>
            Clear Filters
          </button>
        )}
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="days-list">
        {sortedDays.map(day => (
          <div key={day} className={`day-group ${expandedDay === day ? 'expanded' : ''}`}>
            <div className="day-header" onClick={() => setExpandedDay(expandedDay === day ? null : day)}>
              <div className="day-info">
                <h3>{new Date(day).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h3>
                <span className="count-badge">{groupedByDay[day].length} Customers</span>
              </div>
              {expandedDay === day ? <ChevronUp /> : <ChevronDown />}
            </div>

            {expandedDay === day && (
              <div className="customers-grid">
                {groupedByDay[day].map((booking) => (
                  <div key={booking._id} className="customer-card premium-card">
                    <div className="customer-main">
                      <div className="customer-avatar">
                        <User size={20} />
                      </div>
                      <div className="customer-details">
                        <h4>{booking.customer_id?.name || 'Anonymous Client'}</h4>
                        <p><Mail size={12} /> {booking.customer_id?.email || 'No email'}</p>
                        <p><Phone size={12} /> {booking.customer_id?.phone || 'No phone'}</p>
                      </div>
                    </div>
                    <div className="booking-info">
                      <div className="info-item">
                        <Clock size={14} />
                        <span>Booked: {new Date(booking.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className="info-item">
                        <Users size={14} />
                        <span>Barber: {booking.barber_id?.name || 'Any'}</span>
                      </div>
                      <div className="status-tag" data-status={booking.status}>
                        {booking.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        {sortedDays.length === 0 && (
          <div className="empty-state">
            <Users size={48} />
            <p>No customer records found for the selected filters.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomersPage;
