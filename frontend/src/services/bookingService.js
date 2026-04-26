import api from './api';

export const createBooking = async (bookingData) => {
  try {
    const response = await api.post('/customers/bookings', bookingData);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBookingLiveStatus = async (bookingId) => {
  try {
    const response = await api.get(`/customers/bookings/${bookingId}/live`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getCustomerBookings = async () => {
  try {
    const response = await api.get('/customers/bookings');
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const rateBookingServices = async (bookingId, ratings) => {
  try {
    const response = await api.post(`/customers/bookings/${bookingId}/rate`, { ratings });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const cancelBooking = async (bookingId) => {
  try {
    const response = await api.post(`/customers/bookings/${bookingId}/cancel`);
    return response.data;
  } catch (error) {
    throw error;
  }
};


