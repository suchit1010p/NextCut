import api from './api';

export const createBooking = async (bookingData) => {
  try {
    const response = await api.post('/customers/bookings', bookingData);
    return response.data;
  } catch (error) {
    throw error;
  }
};
