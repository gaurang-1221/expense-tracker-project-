import api from './axios.js';

export const getExpenses = async (params) => {
  const { data } = await api.get('/expenses', { params });
  return data;
};

export const getExpenseSummary = async (params) => {
  const { data } = await api.get('/expenses/summary', { params });
  return data;
};

export const getExpense = async (id) => {
  const { data } = await api.get(`/expenses/${id}`);
  return data;
};

export const createExpense = async (payload) => {
  const { data } = await api.post('/expenses', payload);
  return data;
};

export const updateExpense = async (id, payload) => {
  const { data } = await api.put(`/expenses/${id}`, payload);
  return data;
};

export const deleteExpense = async (id) => {
  const { data } = await api.delete(`/expenses/${id}`);
  return data;
};
