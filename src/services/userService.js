import api from './api'

export const userService = {
  getAll: (activeOnly) => {
    const params = activeOnly !== undefined ? { activeOnly } : {}
    return api.get('/users', { params }).then(r => r.data)
  },
  getById: (id) => api.get(`/users/${id}`).then(r => r.data),
  create: (data) => api.post('/users', data).then(r => r.data),
  update: (id, data) => api.put(`/users/${id}`, data).then(r => r.data),
  deactivate: (id) => api.delete(`/users/${id}`).then(r => r.data),
  reactivate: (id) => api.patch(`/users/${id}/reactivate`).then(r => r.data),
}
