import { api } from '../../../services/api.js'

// Module 8 Part A API: delivery calendar, areas and owner delivery settings.

const data = (r) => r.data

/** Builds query params; arrays become repeated keys (variantId=1&variantId=2). */
function params(query) {
  const out = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => out.append(key, v))
    else out.append(key, value)
  }
  return out
}

// Public
export const fetchAvailability = ({ from, to, areaId, district, town, variantIds, productIds, extraPreparationDays } = {}) =>
  api
    .get('/delivery/availability', {
      params: params({ from, to, areaId, district, town, variantId: variantIds, productId: productIds, extraPreparationDays }),
    })
    .then(data)
export const fetchDeliveryAreas = () => api.get('/delivery/areas').then(data)

// Owner (A14 Delivery Settings)
export const fetchDeliverySettings = () => api.get('/admin/settings/delivery').then(data)
export const updateDeliverySettings = (body) => api.patch('/admin/settings/delivery', body).then(data)
export const createDeliveryArea = (body) => api.post('/admin/settings/delivery/areas', body).then(data)
export const updateDeliveryArea = (id, body) => api.put(`/admin/settings/delivery/areas/${id}`, body).then(data)
export const addBlockedDate = (body) => api.post('/admin/settings/blocked-dates', body).then(data)
export const deleteBlockedDate = (id) => api.delete(`/admin/settings/blocked-dates/${id}`)
