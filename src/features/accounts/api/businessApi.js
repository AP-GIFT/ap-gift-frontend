import { API_BASE_URL } from '../../../constants/config.js'
import { api } from '../../../services/api.js'

// Public business information and the owner's general settings and policies.

export const fetchBusinessInfo = () => api.get('/business').then((r) => r.data)

export const fetchBusinessProfile = () => api.get('/admin/settings/business').then((r) => r.data)
export const updateBusinessProfile = (body) => api.put('/admin/settings/business', body).then((r) => r.data)
export const removeBusinessLogo = () => api.delete('/admin/settings/business/logo').then((r) => r.data)
export function uploadBusinessLogo(file) {
  const form = new FormData()
  form.append('file', file)
  return api.post('/admin/settings/business/logo', form, { timeout: 60000 }).then((r) => r.data)
}

export const fetchPolicies = () => api.get('/admin/settings/policies').then((r) => r.data)
export const createPolicy = (body) => api.post('/admin/settings/policies', body).then((r) => r.data)
export const updatePolicy = (id, body) => api.put(`/admin/settings/policies/${id}`, body).then((r) => r.data)
export const deletePolicy = (id) => api.delete(`/admin/settings/policies/${id}`)

/** Turns an API file path such as /api/v1/files/{id} into a full URL for <img src>. */
export function fileUrl(path) {
  if (!path) return null
  const origin = new URL(API_BASE_URL, window.location.origin).origin
  return `${origin}${path}`
}
