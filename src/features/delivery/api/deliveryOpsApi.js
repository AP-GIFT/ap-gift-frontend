import { api } from '../../../services/api.js'

// Module 8 Part B API: delivery management (A11), couriers (A14), tracking (C11), reports (A13), exports (A15).

const data = (r) => r.data
const enc = encodeURIComponent
const clean = (query) => Object.fromEntries(Object.entries(query ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== ''))

// Owner: deliveries
export const fetchDeliveries = (filters) => api.get('/admin/deliveries', { params: clean(filters) }).then(data)
export const fetchDelivery = (reference) => api.get(`/admin/deliveries/${enc(reference)}`).then(data)
export const createDelivery = (orderReference) => api.post('/admin/deliveries', { orderReference }).then(data)
export const scheduleDelivery = (reference, body) => api.put(`/admin/deliveries/${enc(reference)}/schedule`, body).then(data)
export const assignCourier = (reference, body) => api.put(`/admin/deliveries/${enc(reference)}/courier`, body).then(data)
export const changeDeliveryStatus = (reference, body) => api.post(`/admin/deliveries/${enc(reference)}/status`, body).then(data)
export const addDeliveryUpdate = (reference, body) => api.post(`/admin/deliveries/${enc(reference)}/updates`, body).then(data)
export const recordCourierCost = (reference, body) => api.put(`/admin/deliveries/${enc(reference)}/courier-cost`, body).then(data)

// Owner: couriers
export const fetchCouriers = () => api.get('/admin/couriers').then(data)
export const createCourier = (body) => api.post('/admin/couriers', body).then(data)
export const updateCourier = (id, body) => api.put(`/admin/couriers/${id}`, body).then(data)

// Public tracking. The tracking token is kept in memory only and sent as a header, never in the URL.
export const startTrackingLookup = (orderReference, phone) => api.post('/tracking/verify', { orderReference, phone }).then(data)
export const confirmTrackingCode = (verificationId, code) => api.post('/tracking/verify/confirm', { verificationId, code }).then(data)
export const fetchTracking = (reference, token) =>
  api.get(`/tracking/${enc(reference)}`, { headers: token ? { 'X-Tracking-Token': token } : {} }).then(data)

// Owner: reports and exports
export const fetchReport = (type, range) => api.get(`/admin/reports/${type}`, { params: clean(range) }).then(data)
export const fetchExportTypes = () => api.get('/admin/exports').then(data)

/** Downloads a CSV export through the authenticated client and saves it under the server's file name. */
export async function downloadExport(type, range) {
  const response = await api.get(`/admin/exports/${enc(type)}`, {
    params: clean(range),
    responseType: 'blob',
    timeout: 5 * 60 * 1000,
  })
  const disposition = response.headers?.['content-disposition'] ?? ''
  const match = /filename="?([^";]+)"?/i.exec(disposition)
  const url = URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = url
  link.download = match?.[1] ?? `ap-gift-${type}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoking straight after click() can cancel the download in some browsers; give it a moment first.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return Number(response.headers?.['x-export-rows'] ?? 0)
}
