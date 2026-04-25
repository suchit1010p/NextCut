import React, { useState, useEffect } from 'react';
import { Store, Plus, Edit2, Trash2, Image as ImageIcon, MapPin, Phone, Clock, Loader2, Save, X } from 'lucide-react';
import { getOwnerOverview, createSaloon, updateSaloon, addServiceToSaloon, updateServiceInSaloon, deleteServiceFromSaloon } from '../services/authService';

import './Saloon.css';

const SaloonPage = () => {
  const [saloons, setSaloons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Modals / Forms
  const [showSaloonModal, setShowSaloonModal] = useState(false);
  const [saloonStep, setSaloonStep] = useState(1);
  const [editingSaloon, setEditingSaloon] = useState(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [activeSaloonId, setActiveSaloonId] = useState(null);
  const [editingService, setEditingService] = useState(null);


  const [saloonForm, setSaloonForm] = useState({
    name: '',
    location: '',
    contact: '',
    imageUrl: '',
    batchDuration: 30,
    openingHours: { open: '09:00', close: '21:00' }
  });

  const [serviceForm, setServiceForm] = useState({
    name: '',
    description: '',
    price: '',
    duration: 30
  });


  const fetchOverview = async () => {
    try {
      const response = await getOwnerOverview();
      setSaloons(response.data.saloons);
    } catch (err) {
      setError('Failed to fetch saloons');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const handleSaloonSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editingSaloon) {
        await updateSaloon(editingSaloon._id, saloonForm);
      } else {
        await createSaloon(saloonForm);
      }
      setShowSaloonModal(false);
      fetchOverview();
    } catch (err) {
      setError('Failed to save saloon');
    } finally {
      setIsLoading(false);
    }
  };

  const handleServiceSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      if (editingService) {
        await updateServiceInSaloon(activeSaloonId, editingService._id, serviceForm);
      } else {
        await addServiceToSaloon(activeSaloonId, serviceForm);
      }
      setShowServiceModal(false);
      fetchOverview();
    } catch (err) {
      setError('Failed to save service');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteService = async (saloonId, serviceId) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    setIsLoading(true);
    try {
      await deleteServiceFromSaloon(saloonId, serviceId);
      fetchOverview();
    } catch (err) {
      setError('Failed to delete service');
    } finally {
      setIsLoading(false);
    }
  };


  const openEditSaloon = (saloon) => {
    setEditingSaloon(saloon);
    setSaloonForm({
      name: saloon.name,
      location: saloon.location,
      contact: saloon.contact,
      imageUrl: saloon.imageUrl || '',
      batchDuration: saloon.batchDuration,
      openingHours: saloon.openingHours
    });
    setSaloonStep(1);
    setShowSaloonModal(true);
  };


  const openAddService = (saloonId) => {
    setActiveSaloonId(saloonId);
    setEditingService(null);
    setServiceForm({ name: '', description: '', price: '', duration: 30 });
    setShowServiceModal(true);
  };

  const openEditService = (saloonId, service) => {
    setActiveSaloonId(saloonId);
    setEditingService(service);
    setServiceForm({
      name: service.name,
      description: service.description,
      price: service.price,
      duration: service.duration
    });
    setShowServiceModal(true);
  };

  if (isLoading && saloons.length === 0) {
    return (
      <div className="loading-screen">
        <Loader2 className="animate-spin" size={40} />
        <p>Loading your saloons...</p>
      </div>
    );
  }

  return (
    <div className="saloon-page dashboard-container">
      <header className="page-header">
        <div>
          <h1>Saloon Management</h1>
          <p>Manage your properties, services and images</p>
        </div>
        <button className="btn-primary" onClick={() => { 
          setEditingSaloon(null); 
          setSaloonForm({ name: '', location: '', contact: '', imageUrl: '', batchDuration: 30, openingHours: { open: '09:00', close: '21:00' } }); 
          setSaloonStep(1);
          setShowSaloonModal(true); 
        }}>
          <Plus size={20} />
          Add New Saloon
        </button>

      </header>

      {error && <div className="error-banner">{error}</div>}

      <div className="saloon-grid">
        {saloons.map((saloon) => (
          <div key={saloon._id} className="saloon-card premium-card">
            <div className="saloon-image-section">
              <img src={saloon.imageUrl || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&q=80&w=1000'} alt={saloon.name} />
              <button className="edit-image-btn" onClick={() => openEditSaloon(saloon)}>
                <ImageIcon size={18} />
                Change Image
              </button>
            </div>
            
            <div className="saloon-info">
              <div className="info-header">
                <h3>{saloon.name}</h3>
                <button className="icon-btn" onClick={() => openEditSaloon(saloon)}><Edit2 size={18} /></button>
              </div>
              <p><MapPin size={14} /> {saloon.location}</p>
              <p><Phone size={14} /> {saloon.contact}</p>
              <p><Clock size={14} /> {saloon.openingHours.open} - {saloon.openingHours.close}</p>
            </div>

            <div className="services-section">
              <div className="section-header">
                <h4>Services</h4>
                <button className="btn-small" onClick={() => openAddService(saloon._id)}>
                  <Plus size={14} /> Add
                </button>
              </div>
              <div className="services-list">
                {saloon.services.map((service) => (
                  <div key={service._id} className="service-card-item">
                    <div className="service-card-content">
                      <div className="service-card-main">
                        <span className="service-card-name">{service.name}</span>
                        <span className="service-card-price">${service.price}</span>
                      </div>
                      <p className="service-card-desc">{service.description}</p>
                      <div className="service-card-meta">
                        <Clock size={12} />
                        <span>{service.duration} mins</span>
                      </div>
                    </div>
                    <div className="service-card-actions">
                      <button className="edit-btn" title="Edit Service" onClick={() => openEditService(saloon._id, service)}>
                        <Edit2 size={16} />
                      </button>
                      <button className="delete-btn" title="Delete Service" onClick={() => handleDeleteService(saloon._id, service._id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>

                  </div>
                ))}
                {saloon.services.length === 0 && (
                  <div className="no-services">
                    <p>No services added yet</p>
                  </div>
                )}
              </div>

            </div>
          </div>
        ))}
      </div>

      {/* Saloon Modal */}
      {showSaloonModal && (
        <div className="modal-overlay">
          <div className="modal-content white-modal saloon-modal">
            <div className="modal-header">
              <div>
                <h2>{editingSaloon ? 'Edit Saloon' : 'Add New Saloon'}</h2>
                <div className="step-indicator">
                  <span className={saloonStep === 1 ? 'active' : 'completed'}>1</span>
                  <div className="step-line" />
                  <span className={saloonStep === 2 ? 'active' : ''}>2</span>
                </div>
              </div>
              <button className="close-btn" onClick={() => setShowSaloonModal(false)}><X size={24} /></button>
            </div>
            
            <form onSubmit={saloonStep === 2 ? handleSaloonSubmit : (e) => { e.preventDefault(); setSaloonStep(2); }}>
              {saloonStep === 1 ? (
                <div className="modal-body">
                  <div className="input-group">
                    <label>Saloon Name</label>
                    <input type="text" value={saloonForm.name} onChange={(e) => setSaloonForm({...saloonForm, name: e.target.value})} placeholder="e.g. The Golden Cut" required />
                  </div>
                  <div className="input-group">
                    <label>Location</label>
                    <div className="input-with-icon">
                      <MapPin size={18} />
                      <input type="text" value={saloonForm.location} onChange={(e) => setSaloonForm({...saloonForm, location: e.target.value})} placeholder="Full address" required />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Contact Number</label>
                    <div className="input-with-icon">
                      <Phone size={18} />
                      <input type="text" value={saloonForm.contact} onChange={(e) => setSaloonForm({...saloonForm, contact: e.target.value})} placeholder="+1 234 567 890" required />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="modal-body">
                  <div className="grid-2-cols">
                    <div className="input-group">
                      <label>Opening Time</label>
                      <input type="time" value={saloonForm.openingHours.open} onChange={(e) => setSaloonForm({...saloonForm, openingHours: {...saloonForm.openingHours, open: e.target.value}})} required />
                    </div>
                    <div className="input-group">
                      <label>Closing Time</label>
                      <input type="time" value={saloonForm.openingHours.close} onChange={(e) => setSaloonForm({...saloonForm, openingHours: {...saloonForm.openingHours, close: e.target.value}})} required />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Batch Duration (minutes)</label>
                    <div className="duration-input">
                      <input type="number" value={saloonForm.batchDuration} onChange={(e) => setSaloonForm({...saloonForm, batchDuration: e.target.value})} required min="1" />
                      <span>mins per slot</span>
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Saloon Image URL</label>
                    <div className="input-with-icon">
                      <ImageIcon size={18} />
                      <input type="text" value={saloonForm.imageUrl} onChange={(e) => setSaloonForm({...saloonForm, imageUrl: e.target.value})} placeholder="https://images.unsplash.com/..." />
                    </div>
                  </div>
                </div>
              )}

              <div className="modal-footer">
                {saloonStep === 1 ? (
                  <>
                    <button type="button" className="btn-secondary" onClick={() => setShowSaloonModal(false)}>Cancel</button>
                    <button type="submit" className="btn-primary">Next Step</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn-secondary" onClick={() => setSaloonStep(1)}>Back</button>
                    <button type="submit" className="btn-primary">
                      <Save size={18} />
                      {editingSaloon ? 'Update Saloon' : 'Create Saloon'}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}


      {/* Service Modal */}
      {showServiceModal && (
        <div className="modal-overlay">
          <div className="modal-content white-modal service-modal-premium">
            <div className="modal-header">
              <div>
                <h2>{editingService ? 'Edit Service' : 'Add New Service'}</h2>
                <p className="modal-subtitle">Configure your service details below</p>
              </div>
              <button className="close-btn" onClick={() => setShowServiceModal(false)}><X size={24} /></button>
            </div>
            <form onSubmit={handleServiceSubmit}>
              <div className="modal-body">
                <div className="input-group">
                  <label>Service Name</label>
                  <input type="text" value={serviceForm.name} onChange={(e) => setServiceForm({...serviceForm, name: e.target.value})} placeholder="e.g. Premium Haircut" required />
                </div>
                <div className="input-group">
                  <label>Description</label>
                  <textarea value={serviceForm.description} onChange={(e) => setServiceForm({...serviceForm, description: e.target.value})} placeholder="Describe what's included in this service..." required rows={3} />
                </div>
                <div className="grid-2-cols">
                  <div className="input-group">
                    <label>Price ($)</label>
                    <div className="input-with-icon">
                      <span className="currency-prefix">$</span>
                      <input type="number" value={serviceForm.price} onChange={(e) => setServiceForm({...serviceForm, price: e.target.value})} required min="0" />
                    </div>
                  </div>
                  <div className="input-group">
                    <label>Duration (min)</label>
                    <div className="input-with-icon">
                      <Clock size={18} />
                      <input type="number" value={serviceForm.duration} onChange={(e) => setServiceForm({...serviceForm, duration: e.target.value})} required min="1" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setShowServiceModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">
                  <Save size={18} />
                  {editingService ? 'Update Service' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default SaloonPage;
