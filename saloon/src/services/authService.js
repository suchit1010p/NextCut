import api from './api';

// Owner Auth
export const loginOwner = async (email, password) => {
  return await api.post('/owners/login', { email, password });
};

export const registerOwner = async (ownerData) => {
  return await api.post('/owners/register', ownerData);
};

export const logoutOwner = async () => {
  return await api.post('/owners/logout');
};

export const getOwnerMe = async () => {
  return await api.get('/owners/me');
};

// Owner Management
export const getOwnerOverview = async () => {
  return await api.get('/owners/overview');
};

export const getOwnerDashboard = async () => {
  return await api.get('/owners/dashboard');
};

export const createSaloon = async (saloonData) => {
  return await api.post('/owners/saloons', saloonData);
};

export const updateSaloon = async (saloonId, saloonData) => {
  return await api.patch(`/owners/saloons/${saloonId}`, saloonData);
};

export const addServiceToSaloon = async (saloonId, serviceData) => {
  return await api.post(`/owners/saloons/${saloonId}/services`, serviceData);
};

export const updateServiceInSaloon = async (saloonId, serviceId, serviceData) => {
  return await api.patch(`/owners/saloons/${saloonId}/services/${serviceId}`, serviceData);
};

export const deleteServiceFromSaloon = async (saloonId, serviceId) => {
  return await api.delete(`/owners/saloons/${saloonId}/services/${serviceId}`);
};


export const registerBarber = async (barberData) => {
  return await api.post('/barbers/register', barberData);
};

export const assignBarberToSaloon = async (saloonId, barberId) => {
  return await api.patch(`/owners/saloons/${saloonId}/barbers/${barberId}/assign`);
};

export const unassignBarberFromSaloon = async (saloonId, barberId) => {
  return await api.delete(`/owners/saloons/${saloonId}/barbers/${barberId}`);
};

export const getOwnerBookings = async (startDate, endDate) => {
  let url = '/owners/bookings';
  if (startDate && endDate) {
    url += `?startDate=${startDate}&endDate=${endDate}`;
  }
  return await api.get(url);
};

// Barber Auth
export const loginBarber = async (email, password) => {
  return await api.post('/barbers/login', { email, password });
};

export const logoutBarber = async () => {
  return await api.post('/barbers/logout');
};

export const getBarberMe = async () => {
  return await api.get('/barbers/me');
};

export const updateBarberStatus = async (isOnDuty) => {
  return await api.patch('/barbers/status', { isOnDuty });
};

export const getBarberDashboard = async () => {
  return await api.get('/barbers/dashboard');
};

export const createBarberSlot = async (slotData) => {
  return await api.post('/barbers/slots', slotData);
};

export const updateBarberSlot = async (slotId, slotData) => {
  return await api.patch(`/barbers/slots/${slotId}`, slotData);
};

export const deleteBarberSlot = async (slotId) => {
  return await api.delete(`/barbers/slots/${slotId}`);
};

export const updateBookingStatus = async (bookingId, status) => {
  return await api.patch(`/barbers/bookings/${bookingId}/status`, { status });
};



