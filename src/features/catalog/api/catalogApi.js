import { api } from '../../../services/api.js'

// Module 2 catalog API (public browsing and owner administration).

/** Drops empty values so URLs stay clean; arrays become repeated parameters. */
function params(query) {
  const out = new URLSearchParams()
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) value.forEach((v) => v !== '' && out.append(key, v))
    else out.append(key, value)
  }
  return out
}

// Public
export const fetchProducts = (query) => api.get('/products', { params: params(query) }).then((r) => r.data)
export const fetchProduct = (idOrSlug) => api.get(`/products/${encodeURIComponent(idOrSlug)}`).then((r) => r.data)
export const fetchCategories = () => api.get('/categories').then((r) => r.data)
export const fetchFacets = (category) => api.get('/products/facets', { params: params({ category }) }).then((r) => r.data)

// Owner products
export const fetchAdminProducts = (query) => api.get('/admin/products', { params: params(query) }).then((r) => r.data)
export const fetchAdminProduct = (id) => api.get(`/admin/products/${id}`).then((r) => r.data)
export const fetchCatalogSummary = () => api.get('/admin/products/summary').then((r) => r.data)
export const createProduct = (body) => api.post('/admin/products', body).then((r) => r.data)
export const updateProduct = (id, body) => api.patch(`/admin/products/${id}`, body).then((r) => r.data)
export const changeProductStatus = (id, status) =>
  api.patch(`/admin/products/${id}/status`, { status }).then((r) => r.data)
export function uploadProductImage(id, file, altText) {
  const form = new FormData()
  form.append('file', file)
  if (altText) form.append('altText', altText)
  return api.post(`/admin/products/${id}/images`, form, { timeout: 60000 }).then((r) => r.data)
}
export const deleteProductImage = (id, imageId) => api.delete(`/admin/products/${id}/images/${imageId}`).then((r) => r.data)
export const reorderProductImages = (id, imageIds) =>
  api.put(`/admin/products/${id}/images/order`, { imageIds }).then((r) => r.data)

// Owner categories
export const fetchAdminCategories = () => api.get('/admin/categories').then((r) => r.data)
export const createCategory = (body) => api.post('/admin/categories', body).then((r) => r.data)
export const updateCategory = (id, body) => api.patch(`/admin/categories/${id}`, body).then((r) => r.data)
export function uploadCategoryImage(id, file) {
  const form = new FormData()
  form.append('file', file)
  return api.post(`/admin/categories/${id}/image`, form, { timeout: 60000 }).then((r) => r.data)
}
export const deleteCategoryImage = (id) => api.delete(`/admin/categories/${id}/image`).then((r) => r.data)

// Owner dashboard
export const fetchDashboard = (from, to) => api.get('/admin/dashboard', { params: params({ from, to }) }).then((r) => r.data)
