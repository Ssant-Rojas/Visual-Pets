import api from './api'

export const appointmentService = {
  getAll: () => api.get('/appointments').then(r => r.data),
  getUpcoming: () => api.get('/appointments/upcoming').then(r => r.data),
  getStats: () => api.get('/appointments/stats').then(r => r.data),
  getSales: (from, to) => api.get(`/appointments/sales?from=${from}&to=${to}`).then(r => r.data),
  getById: (id) => api.get(`/appointments/${id}`).then(r => r.data),
  getByPet: (petId) => api.get(`/appointments/pet/${petId}`).then(r => r.data),
  create: (data) => api.post('/appointments', data).then(r => r.data),
  update: (id, data) => api.put(`/appointments/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/appointments/${id}`),
}
