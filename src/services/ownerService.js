import api from './api'

export const ownerService = {
  getAll: () => api.get('/owners').then(r => r.data),
  getById: (id) => api.get(`/owners/${id}`).then(r => r.data),
  create: (data) => api.post('/owners', data).then(r => r.data),
  update: (id, data) => api.put(`/owners/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/owners/${id}`),
}
