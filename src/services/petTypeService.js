import api from './api'

export const petTypeService = {
  getAll: () => api.get('/pet-types').then(r => r.data),
  create: (data) => api.post('/pet-types', data).then(r => r.data),
  delete: (id) => api.delete(`/pet-types/${id}`),
}
