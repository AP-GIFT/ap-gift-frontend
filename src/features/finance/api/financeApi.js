import { api } from '../../../services/api.js'

// Module 7 Part B owner finance API. Every route is owner-only on the server (/admin/**).
// Money is sent and received as decimal strings; the client never calculates balances or profit.

const data = (r) => r.data
const ref = (orderReference) => encodeURIComponent(orderReference)
const withKey = (key) => ({ headers: { 'Idempotency-Key': key } })
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))

// Customer payments (A10) and the embedded order payment panel (A04)
export const fetchCustomerPayments = (params) => api.get('/admin/payments/customers', { params: clean(params) }).then(data)
export const fetchProofQueue = () => api.get('/admin/payments/proofs').then(data)
export const fetchOrderPayments = (orderReference) => api.get(`/admin/orders/${ref(orderReference)}/payments`).then(data)
export const recordOrderPayment = (orderReference, body, key) =>
  api.post(`/admin/orders/${ref(orderReference)}/payments`, body, withKey(key)).then(data)
export const recordCourierRemittance = (orderReference, body, key) =>
  api.post(`/admin/orders/${ref(orderReference)}/payments/remittance`, body, withKey(key)).then(data)
export const verifyPaymentProof = (orderReference, proofId, body, key) =>
  api.post(`/admin/orders/${ref(orderReference)}/payment-proofs/${proofId}/verify`, body ?? {}, withKey(key)).then(data)
export const rejectPaymentProof = (orderReference, proofId, reason) =>
  api.post(`/admin/orders/${ref(orderReference)}/payment-proofs/${proofId}/reject`, { reason }).then(data)
export const recordRefund = (orderReference, body, key) =>
  api.post(`/admin/orders/${ref(orderReference)}/refunds`, body, withKey(key)).then(data)

// Costing and summaries
export const fetchOrderCosting = (orderReference) => api.get(`/admin/orders/${ref(orderReference)}/costing`).then(data)
export const fetchFinancialSummary = (params) => api.get('/admin/finance/summary', { params: clean(params) }).then(data)

// Supplier and service provider payments
export const fetchSupplierPayables = (params) => api.get('/admin/payables/suppliers', { params: clean(params) }).then(data)
export const fetchSupplierPayable = (purchaseId) => api.get(`/admin/payables/suppliers/${purchaseId}`).then(data)
export const paySupplier = (purchaseId, body, key) =>
  api.post(`/admin/payables/suppliers/${purchaseId}/payments`, body, withKey(key)).then(data)
export const fetchProviderPayables = (params) => api.get('/admin/payables/providers', { params: clean(params) }).then(data)
export const fetchProviderPayable = (jobId) => api.get(`/admin/payables/providers/${jobId}`).then(data)
export const payProvider = (jobId, body, key) =>
  api.post(`/admin/payables/providers/${jobId}/payments`, body, withKey(key)).then(data)
export const voidPayablePayment = (paymentId, reason) =>
  api.post(`/admin/payables/payments/${paymentId}/void`, { reason }).then(data)

// Expenses (A12)
export const fetchExpenses = (params) => api.get('/admin/expenses', { params: clean(params) }).then(data)
export const fetchExpense = (id) => api.get(`/admin/expenses/${id}`).then(data)
export const createExpense = (body, key) => api.post('/admin/expenses', body, withKey(key)).then(data)
export const updateExpense = (id, body) => api.patch(`/admin/expenses/${id}`, body).then(data)
export const voidExpense = (id, reason, version) => api.post(`/admin/expenses/${id}/void`, { reason, version }).then(data)
export function attachExpenseReceipt(id, file) {
  const form = new FormData()
  form.append('file', file)
  return api.post(`/admin/expenses/${id}/receipt`, form).then(data)
}
export const fetchExpenseCategories = () => api.get('/admin/expense-categories').then(data)
export const createExpenseCategory = (body) => api.post('/admin/expense-categories', body).then(data)
export const updateExpenseCategory = (id, body) => api.patch(`/admin/expense-categories/${id}`, body).then(data)

/** Private files (receipts) are fetched with the signed-in user's token, never through a public link. */
export const fetchPrivateFile = (url) => api.get(url.replace(/^\/api\/v1/, ''), { responseType: 'blob' }).then(data)
