import { api } from '../../../services/api.js'

// Module 3 API: cart, gift boxes, special requests, reference images, bulk inquiries, design approval.
// Guests are identified by an HttpOnly cart cookie (sent automatically, withCredentials);
// customers by their access token. Every change returns the recalculated cart or box.

export const getCart = () => api.get('/cart').then((r) => r.data)
export const mergeCart = () => api.post('/cart/merge').then((r) => r.data)
export const addCartItem = (body) => api.post('/cart/items', body).then((r) => r.data)
export const updateCartItem = (id, body) => api.patch(`/cart/items/${id}`, body).then((r) => r.data)
export const removeCartItem = (id) => api.delete(`/cart/items/${id}`).then((r) => r.data)
export const getCheckoutDraft = () => api.get('/cart/checkout-draft').then((r) => r.data)

export function uploadReferenceImage(file) {
  const form = new FormData()
  form.append('file', file)
  return api.post('/cart/uploads', form, { timeout: 60000 }).then((r) => r.data)
}

/** Private files are fetched with the caller's credentials and shown through an object URL. */
export const fetchFileBlob = (url) => api.get(url.replace(/^\/api\/v1/, ''), { responseType: 'blob' }).then((r) => r.data)

// Gift boxes
export const getGiftBoxOptions = () => api.get('/cart/gift-boxes/options').then((r) => r.data)
export const getCurrentGiftBox = () => api.get('/cart/gift-boxes/current').then((r) => (r.status === 204 ? null : r.data))
export const startGiftBox = () => api.post('/cart/gift-boxes').then((r) => r.data)
export const getGiftBox = (id) => api.get(`/cart/gift-boxes/${id}`).then((r) => r.data)
export const deleteGiftBox = (id) => api.delete(`/cart/gift-boxes/${id}`).then((r) => r.data)
export const addGiftBoxItem = (id, body) => api.post(`/cart/gift-boxes/${id}/items`, body).then((r) => r.data)
export const updateGiftBoxItem = (id, componentId, quantity) =>
  api.patch(`/cart/gift-boxes/${id}/items/${componentId}`, { quantity }).then((r) => r.data)
export const removeGiftBoxItem = (id, componentId) =>
  api.delete(`/cart/gift-boxes/${id}/items/${componentId}`).then((r) => r.data)
export const personalizeGiftBox = (id, body) => api.put(`/cart/gift-boxes/${id}/personalization`, body).then((r) => r.data)
export const addGiftBoxToCart = (id) => api.post(`/cart/gift-boxes/${id}/add-to-cart`).then((r) => r.data)

// Special sourcing requests
export const addSpecialRequest = (body) => api.post('/cart/special-requests', body).then((r) => r.data)
export const updateSpecialRequest = (id, body) => api.put(`/cart/special-requests/${id}`, body).then((r) => r.data)

// Bulk inquiries
export const getBulkRules = () => api.get('/bulk-inquiries/rules').then((r) => r.data)
export const listBulkInquiries = () => api.get('/bulk-inquiries').then((r) => r.data)
export const getBulkInquiry = (id) => api.get(`/bulk-inquiries/${id}`).then((r) => r.data)
export const createBulkInquiry = (body) => api.post('/bulk-inquiries', body).then((r) => r.data)
export const updateBulkInquiry = (id, body) => api.put(`/bulk-inquiries/${id}`, body).then((r) => r.data)
export const deleteBulkInquiry = (id) => api.delete(`/bulk-inquiries/${id}`)
export const submitBulkInquiry = (id) => api.post(`/bulk-inquiries/${id}/submit`).then((r) => r.data)

// Design approval (customer)
export const listMyDesigns = () => api.get('/me/designs').then((r) => r.data)
export const getMyDesign = (id) => api.get(`/me/designs/${id}`).then((r) => r.data)
export const approveDesign = (id, version, comment) =>
  api.post(`/me/designs/${id}/versions/${version}/approve`, { comment: comment || null }).then((r) => r.data)
export const requestDesignChanges = (id, version, message) =>
  api.post(`/me/designs/${id}/versions/${version}/request-changes`, { message }).then((r) => r.data)

// Design approval (owner)
export const listOwnerDesigns = (query) => api.get('/admin/designs', { params: { size: 50, ...query } }).then((r) => r.data.content)
export const getOwnerDesign = (id) => api.get(`/admin/designs/${id}`).then((r) => r.data)
export function uploadDesignVersion(id, file, note) {
  const form = new FormData()
  form.append('file', file)
  if (note) form.append('note', note)
  return api.post(`/admin/designs/${id}/versions`, form, { timeout: 60000 }).then((r) => r.data)
}
