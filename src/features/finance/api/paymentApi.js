import { api } from '../../../services/api.js'

// Module 7 Part A payment API.

const data = (r) => r.data

// Public (C08 checkout): enabled payment methods only, never bank account details.
export const fetchPaymentMethods = () => api.get('/payment-methods').then(data)

// Owner (A14 Payment Settings)
export const fetchPaymentSettings = () => api.get('/admin/settings/payments').then(data)
export const updatePaymentSettings = (body) => api.patch('/admin/settings/payments', body).then(data)

// Order-linked endpoints. Module 4 (orders) exposes these routes on top of the Module 7 backend services; until
// it exists they return 404. Contract: project-docs/INTEGRATION_CONTRACTS.md (M7 section).
const orderPath = (orderReference) => `/orders/${encodeURIComponent(orderReference)}`
export const requestStripeCheckout = (orderReference, start = true) =>
  api.post(`${orderPath(orderReference)}/stripe-checkout`, null, { params: { start } }).then(data)
export const fetchOrderPayment = (orderReference) => api.get(`${orderPath(orderReference)}/payment`).then(data)
export const fetchBankTransferInstructions = (orderReference) =>
  api.get(`${orderPath(orderReference)}/payment/bank-transfer`).then(data)
export const fetchPaymentProofs = (orderReference) => api.get(`${orderPath(orderReference)}/payment-proofs`).then(data)

/**
 * Uploads a bank transfer receipt with the transfer details as multipart form data.
 * The idempotency key stays the same for retries of one submission so a double click cannot create two proofs.
 */
export function submitPaymentProof(orderReference, { file, amountTransferred, transactionReference, paymentDate, idempotencyKey }) {
  const form = new FormData()
  form.append('file', file)
  form.append('amountTransferred', amountTransferred)
  form.append('transactionReference', transactionReference)
  form.append('paymentDate', paymentDate)
  return api
    .post(`${orderPath(orderReference)}/payment-proofs`, form, { headers: { 'Idempotency-Key': idempotencyKey } })
    .then(data)
}
