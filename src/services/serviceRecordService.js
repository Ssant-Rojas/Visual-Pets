import api from './api'

export const serviceRecordService = {
  getAll: () => api.get('/service-records').then(r => r.data),
  getById: (id) => api.get(`/service-records/${id}`).then(r => r.data),
  getByPet: (petId) => api.get(`/service-records/pet/${petId}`).then(r => r.data),
  create: (data) => api.post('/service-records', data).then(r => r.data),
  updatePhotos: (id, data) => api.patch(`/service-records/${id}/photos`, data).then(r => r.data),
  delete: (id) => api.delete(`/service-records/${id}`),
}
