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

      <div className="customers-table-container glass-card">
        {filteredBookings.length > 0 ? (
          <div className="table-responsive">
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Date & Time</th>
                  <th>Barber</th>
                  <th>Services</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <div className="table-customer-info">
                        <div className="table-avatar">{booking.customer_id?.name?.charAt(0) || 'A'}</div>
                        <span className="customer-name">{booking.customer_id?.name || 'Anonymous'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="table-contact">
                        <span>{booking.customer_id?.email || 'N/A'}</span>
                        <small>{booking.customer_id?.phone || 'N/A'}</small>
                      </div>
                    </td>
                    <td>
                      <div className="table-time">
                        <span>{new Date(booking.booked_at || booking.createdAt).toLocaleDateString()}</span>
                        <small>{new Date(booking.booked_at || booking.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small>
                      </div>
                    </td>
                    <td>
                      <span className="table-barber">{booking.barber_id?.name || 'Any'}</span>
                    </td>
                    <td>
                      <div className="table-services">
                        {booking.service_ids?.map(s => (
                          <span key={s._id} className="service-tag">{s.name}</span>
                        ))}
                        {(!booking.service_ids || booking.service_ids.length === 0) && booking.service_id && (
                          <span className="service-tag">{booking.service_id.name}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="table-amount">₹{booking.amount}</span>
                    </td>
                    <td>
                      <span className="status-tag" data-status={booking.status}>
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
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
