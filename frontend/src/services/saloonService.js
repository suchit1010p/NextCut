import api from './api';

export const getSaloons = async () => {
  try {
    const response = await api.get('/customers/saloons');
    return response.data.saloons;
  } catch (error) {
    throw error;
  }
};

export const getSaloonDetails = async (saloonId) => {
  try {
    const response = await api.get(`/customers/saloons/${saloonId}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getBarbersForSaloon = async (saloonId) => {
  try {
    const response = await api.get(`/customers/saloons/${saloonId}/barbers`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

