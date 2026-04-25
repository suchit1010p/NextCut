import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Scissors, Power, CheckCircle2, XCircle, 
  Calendar, Clock, Plus, Trash2, Edit2, Save, X, 
  TrendingUp, Users, AlertCircle, Loader2, 
  Play, Check, Ban, ChevronDown, ChevronUp, RefreshCcw
} from 'lucide-react';

import { 
  updateBarberStatus, getBarberDashboard, 
  createBarberSlot, updateBarberSlot, deleteBarberSlot,
  updateBookingStatus
} from '../services/authService';
import './BarberDashboard.css';

const BarberDashboard = () => {
  const { user } = useAuth();
  const [isOnDuty, setIsOnDuty] = useState(user?.is_on_duty || false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({
    bookingCount: 0,
    completedCount: 0,
    todayEarnings: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [expandedSlot, setExpandedSlot] = useState(null);
  
  // Modal State
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [slotForm, setSlotForm] = useState({
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '12:00',
    status: 'open'
  });

  const fetchData = async () => {
    try {
      const response = await getBarberDashboard();
      setSlots(response.data.slots);
      setBookings(response.data.bookings || []);
      setStats(response.data.totals);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (user) {
      setIsOnDuty(user.is_on_duty);
    }
  }, [user]);

  const handleToggleDuty = async () => {
    setIsUpdating(true);
    try {
      const response = await updateBarberStatus(!isOnDuty);
      setIsOnDuty(response.data.is_on_duty);
    } catch (error) {
      console.error('Failed to update duty status:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleStatusUpdate = async (bookingId, nextStatus) => {
    try {
      await updateBookingStatus(bookingId, nextStatus);
      fetchData(); // Refresh to see updated status
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update status');
    }
  };

  const handleSlotSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      if (editingSlot) {
        await updateBarberSlot(editingSlot._id, slotForm);
      } else {
        await createBarberSlot(slotForm);
      }
      setShowSlotModal(false);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save slot');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    if (!window.confirm('Are you sure you want to delete this slot?')) return;
    try {
      await deleteBarberSlot(slotId);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete slot');
    }
  };

  const toggleSlotStatus = async (slot) => {
    try {
      const nextStatus = slot.status === 'open' ? 'closed' : 'open';
      await updateBarberSlot(slot._id, { status: nextStatus });
      fetchData();
    } catch (error) {
      alert('Failed to update slot status');
    }
  };

  const openAddModal = () => {
    setEditingSlot(null);
    setSlotForm({
      date: new Date().toISOString().split('T')[0],
      startTime: '09:00',
      endTime: '12:00',
      status: 'open'
    });
    setShowSlotModal(true);
  };

  const openEditModal = (slot) => {
    setEditingSlot(slot);
    setSlotForm({
      date: new Date(slot.date).toISOString().split('T')[0],
      startTime: new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      endTime: new Date(slot.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
      status: slot.status
    });
    setShowSlotModal(true);
  };

  if (isLoading) {
    return (
      <div className="loading-screen">
        <Loader2 className="animate-spin" size={40} />
        <p>Loading your dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-container barber-dashboard">
      {/* Welcome & Status Section */}
      <div className="barber-welcome-section">
        <div className="glass-card welcome-card">
          <div className="welcome-header">
            <div className="avatar-large">
              {user?.name?.charAt(0) || 'B'}
            </div>
            <div className="welcome-text">
              <h1>Welcome back, {user?.name}!</h1>
              <p>Manage your daily schedule and availability</p>
            </div>
          </div>

          <div className="status-control-card">
            <div className="status-info">
              <div className={`status-indicator ${isOnDuty ? 'on-duty' : 'off-duty'}`}>
                {isOnDuty ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                {isOnDuty ? 'Currently ON DUTY' : 'Currently OFF DUTY'}
              </div>
              <p className="status-desc">
                {isOnDuty 
                  ? 'Customers can see you as available and book slots.' 
                  : 'You are hidden from the booking list.'}
              </p>
            </div>
            
            <button 
              className={`duty-toggle-btn ${isOnDuty ? 'active' : ''}`} 
              onClick={handleToggleDuty}
              disabled={isUpdating}
            >
              <Power size={20} />
              {isUpdating ? 'Updating...' : (isOnDuty ? 'Go Off Duty' : 'Go On Duty')}
            </button>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="dashboard-grid stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon purple"><Users size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Total Bookings</span>
            <span className="stat-value">{stats.bookingCount}</span>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon green"><CheckCircle2 size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Completed</span>
            <span className="stat-value">{stats.completedCount}</span>
          </div>
        </div>
        <div className="glass-card stat-card">
          <div className="stat-icon gold"><TrendingUp size={24} /></div>
          <div className="stat-info">
            <span className="stat-label">Today's Earnings</span>
            <span className="stat-value">${stats.todayEarnings}</span>
          </div>
        </div>
      </div>

      {/* Slots Management Section */}
      <section className="slots-section">
        <div className="section-header">
          <div>
            <h2>Queue Management</h2>
            <p>Manage customers and time slots</p>
          </div>
          <div className="section-actions">
            <button 
              className={`btn-secondary btn-refresh ${isLoading ? 'loading' : ''}`} 
              onClick={fetchData}
              disabled={isLoading}
            >
              <RefreshCcw size={20} className={isLoading ? 'animate-spin' : ''} />
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button className="btn-primary" onClick={openAddModal}>
              <Plus size={20} />
              Create New Slot
            </button>
          </div>
        </div>


        <div className="slots-grid-container">
          {slots.length > 0 ? slots.map(slot => {
            const booked = Number(slot.booked_minutes || 0);
            const total = Number(slot.total_capacity_minutes || 0);
            const percentage = Math.min(100, (booked / total) * 100);
            const slotBookings = bookings.filter(b => String(b.batch_window_id || b.batchWindow?._id) === String(slot._id));
            const isExpanded = expandedSlot === slot._id;
            
            return (
              <div key={slot._id} className={`glass-card slot-card-large ${isExpanded ? 'expanded' : ''}`}>
                <div className="slot-main-info" onClick={() => setExpandedSlot(isExpanded ? null : slot._id)}>
                  <div className="slot-left">
                    <div className="slot-time-big">
                      {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - 
                      {new Date(slot.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div className="slot-meta">
                      <Calendar size={14} />
                      {new Date(slot.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      <span className={`status-dot ${slot.status}`} />
                      <span className="status-text">{slot.status}</span>
                    </div>
                  </div>

                  <div className="slot-center">
                    <div className="capacity-mini">
                      <div className="capacity-label">
                        <span>Queue Load</span>
                        <span>{booked}/{total}m</span>
                      </div>
                      <div className="progress-bar-bg small">
                        <div 
                          className={`progress-bar-fill ${percentage > 90 ? 'danger' : percentage > 70 ? 'warning' : ''}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="slot-right">
                    <div className="booking-badge">
                      <Users size={14} />
                      {slotBookings.length} Customers
                    </div>
                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="slot-details-expanded">
                    <div className="expanded-actions">
                      <button className="btn-action-small" onClick={() => toggleSlotStatus(slot)}>
                        {slot.status === 'open' ? <Power size={14} /> : <Check size={14} />}
                        {slot.status === 'open' ? 'Close Slot' : 'Open Slot'}
                      </button>
                      <button className="btn-action-small" onClick={() => openEditModal(slot)}>
                        <Edit2 size={14} />
                        Edit Time
                      </button>
                      <button className="btn-action-small text-red-500" onClick={() => handleDeleteSlot(slot._id)}>
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>

                    <div className="customer-list">
                      <h4 className="list-title">Customer Queue</h4>
                      {slotBookings.length > 0 ? (
                        <div className="customer-table">
                          <div className="table-header">
                            <span>Pos</span>
                            <span>Customer</span>
                            <span>Services</span>
                            <span>Status</span>
                            <span className="text-right">Actions</span>
                          </div>
                          {slotBookings.map((booking, idx) => (
                            <div key={booking._id} className={`table-row ${booking.status}`}>
                              <span className="pos">#{booking.queue_position || idx + 1}</span>
                              <span className="name font-bold">{booking.customer_id?.name}</span>
                              <span className="services text-xs text-gray-500">
                                {booking.service_ids?.map(s => s.name).join(', ')}
                                <span className="block text-[10px] text-brand-primary">({booking.estimated_total_time} min)</span>
                              </span>
                              <span className={`status-pill ${booking.status}`}>
                                {booking.status.replace('_', ' ')}
                              </span>
                              <div className="actions">
                                {booking.status === 'scheduled' && (
                                  <button 
                                    className="icon-btn start" 
                                    title="Start Service"
                                    onClick={() => handleStatusUpdate(booking._id, 'in_progress')}
                                  >
                                    <Play size={14} />
                                  </button>
                                )}
                                {booking.status === 'in_progress' && (
                                  <button 
                                    className="icon-btn complete" 
                                    title="Complete"
                                    onClick={() => handleStatusUpdate(booking._id, 'completed')}
                                  >
                                    <Check size={14} />
                                  </button>
                                )}
                                {(booking.status === 'scheduled' || booking.status === 'in_progress') && (
                                  <button 
                                    className="icon-btn cancel" 
                                    title="Cancel"
                                    onClick={() => handleStatusUpdate(booking._id, 'cancelled')}
                                  >
                                    <Ban size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="empty-queue">
                          <Users size={32} className="muted-icon" />
                          <p>No customers booked for this slot yet.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          }) : (
            <div className="empty-slots">
              <AlertCircle size={48} />
              <h3>No slots created yet</h3>
              <p>Start by creating a time window for your services.</p>
            </div>
          )}
        </div>
      </section>

      {/* Add/Edit Slot Modal */}
      {showSlotModal && (
        <div className="modal-overlay">
          <div className="modal-content white-modal slot-modal">
            <div className="modal-header">
              <div>
                <h2>{editingSlot ? 'Update Slot' : 'Create New Slot'}</h2>
                <p className="modal-subtitle">Define the working hours for this window</p>
              </div>
              <button className="close-btn" onClick={() => setShowSlotModal(false)}><X size={24} /></button>
            </div>

            <form onSubmit={handleSlotSubmit}>
              <div className="modal-body">
                <div className="input-group">
                  <label>Date</label>
                  <div className="input-with-icon">
                    <Calendar size={18} />
                    <input 
                      type="date" 
                      value={slotForm.date} 
                      onChange={(e) => setSlotForm({...slotForm, date: e.target.value})} 
                      required 
                    />
                  </div>
                </div>

                <div className="grid-2-cols">
                  <div className="input-group">
                    <label>Start Time</label>
                    <div className="input-with-icon">
                      <Clock size={18} />
                      <input 
                        type="time" 
                        value={slotForm.startTime} 
                        onChange={(e) => setSlotForm({...slotForm, startTime: e.target.value})} 
                        required 
                      />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>End Time</label>
                    <div className="input-with-icon">
                      <Clock size={18} />
                      <input 
                        type="time" 
                        value={slotForm.endTime} 
                        onChange={(e) => setSlotForm({...slotForm, endTime: e.target.value})} 
                        required 
                      />
                    </div>
                  </div>
                </div>

                <div className="input-group">
                  <label>Initial Status</label>
                  <select 
                    value={slotForm.status} 
                    onChange={(e) => setSlotForm({...slotForm, status: e.target.value})}
                    required
                  >
                    <option value="open">Open (Accepting Bookings)</option>
                    <option value="closed">Closed (Manual Control)</option>
                  </select>
                </div>
                
                <div className="modal-info-box">
                  <AlertCircle size={16} />
                  <p>Capacity is automatically calculated based on the duration between start and end time.</p>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowSlotModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={isUpdating}>
                  {isUpdating ? 'Saving...' : (editingSlot ? 'Update Slot' : 'Create Slot')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BarberDashboard;
