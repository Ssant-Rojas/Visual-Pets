import api from './api'

export const petService = {
  getAll: () => api.get('/pets').then(r => r.data),
  getById: (id) => api.get(`/pets/${id}`).then(r => r.data),
  getByOwner: (ownerId) => api.get(`/pets/owner/${ownerId}`).then(r => r.data),
  create: (data) => api.post('/pets', data).then(r => r.data),
  update: (id, data) => api.put(`/pets/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/pets/${id}`),
}
