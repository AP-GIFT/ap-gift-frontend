import { api } from '../../../services/api.js'

// Signed-in user's own account (/api/v1/me/...). The backend identifies the user from the token.

export const fetchMe = () => api.get('/me').then((r) => r.data)
export const fetchAccountSummary = () => api.get('/me/summary').then((r) => r.data)
export const updateProfile = (changes) => api.patch('/me', changes).then((r) => r.data)
export const changePassword = (body) => api.post('/me/password', body)

export const fetchSessions = () => api.get('/me/sessions').then((r) => r.data)
export const revokeSession = (id) => api.delete(`/me/sessions/${id}`)
export const revokeOtherSessions = () => api.post('/me/sessions/revoke-others').then((r) => r.data)

export const fetchVerificationStatus = () => api.get('/me/phone-verification').then((r) => r.data)
export const sendVerificationCode = () => api.post('/me/phone-verification').then((r) => r.data)
export const confirmVerificationCode = (code) =>
  api.post('/me/phone-verification/confirm', { code }).then((r) => r.data)

export const fetchAddresses = () => api.get('/me/addresses').then((r) => r.data)
export const createAddress = (body) => api.post('/me/addresses', body).then((r) => r.data)
export const updateAddress = (id, body) => api.put(`/me/addresses/${id}`, body).then((r) => r.data)
export const deleteAddress = (id) => api.delete(`/me/addresses/${id}`)
export const makeDefaultAddress = (id) => api.post(`/me/addresses/${id}/default`).then((r) => r.data)
