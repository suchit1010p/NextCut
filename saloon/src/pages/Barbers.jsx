import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Scissors, Mail, Phone, ExternalLink, Loader2, X, Save, CheckCircle2 } from 'lucide-react';
import { getOwnerOverview, registerBarber, assignBarberToSaloon, unassignBarberFromSaloon, getOwnerBookings } from '../services/authService';
import './Barbers.css';

const BarbersPage = () => {
  const [saloons, setSaloons] = useState([]);
  const [availableBarbers, setAvailableBarbers] = useState([]);
  const [barberStats, setBarberStats] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [barberStep, setBarberStep] = useState(1);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [activeBarberId, setActiveBarberId] = useState(null);

  const [barberForm, setBarberForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: 'password123',
    saloonId: ''
  });


  const [assignSaloonId, setAssignSaloonId] = useState('');

  const fetchData = async () => {
    try {
      const [overviewRes, bookingsRes] = await Promise.all([
        getOwnerOverview(),
        getOwnerBookings()
      ]);
      
      setSaloons(overviewRes.data.saloons);
      setAvailableBarbers(overviewRes.data.availableBarbers);
      
      // Calculate stats from bookings (only count completed bookings)
      const stats = {};
      bookingsRes.data.bookings.forEach(booking => {
        // Handle case where barber_id might be an object (populated) or a string (ID)
        const barberId = typeof booking.barber_id === 'object' ? booking.barber_id?._id : booking.barber_id;
        
        if (barberId && booking.status === 'completed') {
          stats[barberId] = (stats[barberId] || 0) + 1;
        }
      });
      setBarberStats(stats);
      
    } catch (err) {
      setError('Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddBarber = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await registerBarber(barberForm);
      setShowAddModal(false);
      fetchData();
    } catch (err) {
      setError(err || 'Failed to add barber');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAssignBarber = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await assignBarberToSaloon(assignSaloonId, activeBarberId);
      setShowAssignModal(false);
      fetchData();
    } catch (err) {
      setError('Failed to assign barber');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnassign = async (saloonId, barberId) => {
    if (!window.confirm('Unassign this barber from this saloon?')) return;
    setIsLoading(true);
    try {
      await unassignBarberFromSaloon(saloonId, barberId);
      fetchData();
    } catch (err) {
      setError('Failed to unassign');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading && saloons.length === 0) {
    return (
      <div className="loading-screen">
        <Loader2 className="animate-spin" size={40} />
        <p>Loading barbers...</p>
      </div>
    );
  }

  return (
    <div className="barbers-page dashboard-container">
      <header className="page-header">
        <div>
          <h1>Barber Management</h1>
          <p>Hire new talent and assign them to your locations</p>
        </div>
        <button className="btn-primary" onClick={() => {
          setBarberForm({ name: '', email: '', phone: '', password: 'password123', saloonId: '' });
          setBarberStep(1);
          setShowAddModal(true);
        }}>
          <UserPlus size={20} />
          Add New Barber
        </button>

      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="barbers-content">
        {/* Assigned Barbers */}
        <section className="barber-section">
          <h2>Assigned to Saloons</h2>
          <div className="barber-grid">
            {saloons.map(saloon => (
              saloon.barbers.map(barber => (
                <div key={barber._id} className="barber-card premium-card">
                  <div className="barber-badge">{saloon.name}</div>
                  <div className="barber-header">
                    <div className="avatar">{barber.name.charAt(0)}</div>
                    <div>
                      <h3>{barber.name}</h3>
                      <p className="status"><CheckCircle2 size={14} /> Assigned</p>
                    </div>
                  </div>
                  <div className="barber-details">
                    <p><Mail size={14} /> {barber.email}</p>
                    <p><Phone size={14} /> {barber.phone}</p>
                  </div>
                  <div className="barber-stats">
                    <div className="stat">
                      <span className="stat-value">{barberStats[barber._id] || 0}</span>
                      <span className="stat-label">Customers Served</span>
                    </div>
                  </div>
                  <div className="barber-actions">
                    <button className="btn-unassign" onClick={() => handleUnassign(saloon._id, barber._id)}>
                      Unassign from Saloon
                    </button>
                  </div>
                </div>
              ))
            ))}
          </div>
        </section>

        {/* Available Barbers */}
        <section className="barber-section">
          <h2>Available Barbers (Unassigned)</h2>
          <div className="barber-grid">
            {availableBarbers.map(barber => (
              <div key={barber._id} className="barber-card premium-card available">
                <div className="barber-header">
                  <div className="avatar grey">{barber.name.charAt(0)}</div>
                  <div>
                    <h3>{barber.name}</h3>
                    <p className="status grey">Waiting for Assignment</p>
                  </div>
                </div>
                <div className="barber-details">
                  <p><Mail size={14} /> {barber.email}</p>
                  <p><Phone size={14} /> {barber.phone}</p>
                </div>
                <div className="barber-actions">
                  <button className="btn-primary" onClick={() => { setActiveBarberId(barber._id); setShowAssignModal(true); }}>
                    Assign to Saloon
                  </button>
                </div>
              </div>
            ))}
            {availableBarbers.length === 0 && <p className="empty-msg">No unassigned barbers available.</p>}
          </div>
        </section>
      </div>

      {/* Add Barber Modal */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content white-modal barber-modal">
            <div className="modal-header">
              <div>
                <h2>Add New Barber</h2>
                <div className="step-indicator">
                  <span className={barberStep === 1 ? 'active' : 'completed'}>1</span>
                  <div className="step-line" />
                  <span className={barberStep === 2 ? 'active' : ''}>2</span>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowAddModal(false)}><X size={24} /></button>
            </div>
            
            <form onSubmit={barberStep === 2 ? handleAddBarber : (e) => { e.preventDefault(); setBarberStep(2); }}>
              {barberStep === 1 ? (
                <div className="modal-body">
                  <div className="input-group">
                    <label>Full Name</label>
                    <div className="input-with-icon">
                      <Users size={18} />
                      <input type="text" value={barberForm.name} onChange={(e) => setBarberForm({...barberForm, name: e.target.value})} placeholder="e.g. John Doe" required />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Email Address</label>
                    <div className="input-with-icon">
                      <Mail size={18} />
                      <input type="email" value={barberForm.email} onChange={(e) => setBarberForm({...barberForm, email: e.target.value})} placeholder="john@example.com" required />
                    </div>
                  </div>
                  <div className="grid-2-cols">
                    <div className="input-group">
                      <label>Phone Number</label>
                      <div className="input-with-icon">
                        <Phone size={18} />
                        <input type="tel" value={barberForm.phone} onChange={(e) => setBarberForm({...barberForm, phone: e.target.value})} placeholder="+1 234..." required />
                      </div>
                    </div>
                    <div className="input-group">
                      <label>Temporary Password</label>
                      <input type="text" value={barberForm.password} onChange={(e) => setBarberForm({...barberForm, password: e.target.value})} required />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="modal-body">
                  <div className="input-group">
                    <label>Assign to Saloon</label>
                    <div className="input-with-icon">
                      <Scissors size={18} />
                      <select value={barberForm.saloonId} onChange={(e) => setBarberForm({...barberForm, saloonId: e.target.value})} required>
                        <option value="">-- Choose a Saloon --</option>
                        {saloons.map(s => <option key={s._id} value={s._id}>{s.name} ({s.location})</option>)}
                      </select>
                    </div>
                  </div>
                  <p className="step-hint">The barber will be able to manage their queue at this location.</p>
                </div>
              )}

              <div className="modal-footer">
                {barberStep === 1 ? (
                  <>
                    <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary">Next: Assign Saloon</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn-secondary" onClick={() => setBarberStep(1)}>Back</button>
                    <button type="submit" className="btn-primary">
                      <Save size={18} /> Register & Assign
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Assign Modal */}
      {showAssignModal && (
        <div className="modal-overlay">
          <div className="modal-content white-modal assign-modal">
            <div className="modal-header">
              <div>
                <h2>Assign to Saloon</h2>
                <p className="modal-subtitle">Link this barber to one of your locations</p>
              </div>
              <button className="close-btn" onClick={() => setShowAssignModal(false)}><X size={24} /></button>
            </div>
            <form onSubmit={handleAssignBarber}>
              <div className="modal-body">
                <div className="input-group">
                  <label>Choose Saloon</label>
                  <div className="input-with-icon">
                    <Scissors size={18} />
                    <select value={assignSaloonId} onChange={(e) => setAssignSaloonId(e.target.value)} required>
                      <option value="">-- Select a Saloon --</option>
                      {saloons.map(s => <option key={s._id} value={s._id}>{s.name} ({s.location})</option>)}
                    </select>
                  </div>
                </div>
                <p className="step-hint">Assigning a barber allows them to start accepting bookings at that specific saloon.</p>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowAssignModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">
                  <CheckCircle2 size={18} /> Assign Barber
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default BarbersPage;
