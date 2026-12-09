import { api } from '../../../services/api.js'

// Module 4 order API. Other modules import from ../orders (index.js).
const data = (r) => r.data
const ref = (reference) => encodeURIComponent(reference)

/** POST /orders. The same idempotency key for retries of one submission, so a double click never orders twice. */
export const placeOrder = (body, idempotencyKey) =>
  api.post('/orders', body, { headers: { 'Idempotency-Key': idempotencyKey } }).then(data)

export const fetchMyOrders = (params) => api.get('/me/orders', { params }).then(data)
export const fetchMyOrder = (reference) => api.get(`/me/orders/${ref(reference)}`).then(data)

// Owner (A03, A04)
export const fetchOwnerOrders = (params) => api.get('/admin/orders', { params }).then(data)
export const fetchOwnerOrder = (reference) => api.get(`/admin/orders/${ref(reference)}`).then(data)
export const changeOrderStatus = (reference, body) =>
  api.patch(`/admin/orders/${ref(reference)}/status`, body).then(data)
export const addOrderNote = (reference, note) => api.post(`/admin/orders/${ref(reference)}/notes`, { note }).then(data)
export const cancelOrder = (reference, body) => api.post(`/admin/orders/${ref(reference)}/cancel`, body).then(data)
