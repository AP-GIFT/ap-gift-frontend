import { api } from '../../../services/api.js'

// Module 6 API: inventory, purchases and suppliers (owner only).

function params(query) {
  const out = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    out.append(key, value)
  }
  return out
}

const data = (r) => r.data

// Inventory
export const fetchInventory = (query) => api.get('/admin/inventory', { params: params(query) }).then(data)
export const fetchInventorySummary = () => api.get('/admin/inventory/summary').then(data)
export const fetchVariantStock = (variantId) => api.get(`/admin/inventory/variants/${variantId}`).then(data)
export const fetchMovements = (variantId, page = 0, size = 20) =>
  api.get(`/admin/inventory/variants/${variantId}/movements`, { params: params({ page, size }) }).then(data)
export const adjustStock = (body) => api.post('/admin/inventory/adjustments', body).then(data)
export const updateStockSettings = (variantId, body) =>
  api.patch(`/admin/inventory/variants/${variantId}/settings`, body).then(data)

// Purchases
export const fetchPurchases = (query) => api.get('/admin/purchases', { params: params(query) }).then(data)
export const fetchPurchaseSummary = () => api.get('/admin/purchases/summary').then(data)
export const fetchPurchase = (id) => api.get(`/admin/purchases/${id}`).then(data)
export const createPurchase = (body) => api.post('/admin/purchases', body).then(data)
export const updatePurchase = (id, body) => api.put(`/admin/purchases/${id}`, body).then(data)
export const cancelPurchase = (id, body) => api.post(`/admin/purchases/${id}/cancel`, body).then(data)
/** receiptKey is sent as Idempotency-Key so a repeated submit of the same form is rejected, not doubled. */
export const recordReceipt = (id, receiptKey, body) =>
  api.post(`/admin/purchases/${id}/receipts`, body, { headers: { 'Idempotency-Key': receiptKey } }).then(data)

// Suppliers
export const fetchSuppliers = (query) => api.get('/admin/suppliers', { params: params(query) }).then(data)
export const fetchSupplierTypes = () => api.get('/admin/suppliers/types').then(data)
export const fetchSupplier = (id) => api.get(`/admin/suppliers/${id}`).then(data)
export const createSupplier = (body) => api.post('/admin/suppliers', body).then(data)
export const updateSupplier = (id, body) => api.put(`/admin/suppliers/${id}`, body).then(data)
