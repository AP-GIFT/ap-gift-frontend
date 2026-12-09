import axios from 'axios'
import { API_BASE_URL } from '../constants/config.js'

/**
 * Shared Axios instance for every feature module.
 * Feature modules create their own service files (for example
 * features/catalog/api/catalogApi.js) that import this client.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { Accept: 'application/json' },
})

// Authentication header handling is added by Issue #2 (Accounts and Security).

/**
 * Converts any Axios error into the shape of the backend's standard error body:
 * { status, code, message, fieldErrors: [{ field, message }] }
 */
export function toApiError(error) {
  if (error.response) {
    const body = error.response.data ?? {}
    return {
      status: error.response.status,
      code: body.code ?? 'HTTP_ERROR',
      message: body.message ?? 'Something went wrong. Please try again.',
      fieldErrors: Array.isArray(body.fieldErrors) ? body.fieldErrors : [],
    }
  }
  if (error.request) {
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Cannot reach the server. Check your connection and try again.',
      fieldErrors: [],
    }
  }
  return { status: 0, code: 'CLIENT_ERROR', message: error.message, fieldErrors: [] }
}

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(toApiError(error)),
)
