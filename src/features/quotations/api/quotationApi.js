import { api } from '../../../services/api.js'

// Module 5 API (quotations, decisions, jobs and service providers). Other modules import from ../quotations.
const data = (r) => r.data
const ref = (reference) => encodeURIComponent(reference)

// Owner quotations (A05)
export const fetchOrderQuotations = (reference) => api.get(`/admin/orders/${ref(reference)}/quotations`).then(data)
export const createQuotationVersion = (reference) => api.post(`/admin/orders/${ref(reference)}/quotations`).then(data)
export const fetchQuotation = (id) => api.get(`/admin/quotations/${id}`).then(data)
export const saveQuotationDraft = (id, body) => api.patch(`/admin/quotations/${id}/draft`, body).then(data)
export const validateQuotation = (id) => api.get(`/admin/quotations/${id}/validation`).then(data)
export const sendQuotation = (id, body = {}) => api.post(`/admin/quotations/${id}/send`, body).then(data)

// Customer quotation review (C18)
export const fetchMyQuotations = (reference) => api.get(`/orders/${ref(reference)}/quotations`).then(data)
export const decideQuotation = (id, body) => api.post(`/quotations/${id}/decision`, body).then(data)

// Outsourced jobs (A09)
const params = (query = {}) => Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '' && v != null))
export const fetchJobs = (query) => api.get('/admin/jobs', { params: params(query) }).then(data)
export const fetchJob = (id) => api.get(`/admin/jobs/${id}`).then(data)
export const createJob = (body) => api.post('/admin/jobs', body).then(data)
export const updateJob = (id, body) => api.patch(`/admin/jobs/${id}`, body).then(data)

// Service providers
export const fetchProviders = (query) => api.get('/admin/service-providers', { params: params(query) }).then(data)
export const createProvider = (body) => api.post('/admin/service-providers', body).then(data)
export const updateProvider = (id, body) => api.patch(`/admin/service-providers/${id}`, body).then(data)
