import axios from 'axios'
import { API_BASE_URL } from '../constants/config.js'

/**
 * Shared Axios instance for every feature module.
 * Feature modules create their own service files (for example
 * features/catalog/api/catalogApi.js) that import this client.
 *
 * Authentication (Issue #2):
 * - The short-lived access token is kept only in memory (this module), never in
 *   localStorage or sessionStorage, and sent as "Authorization: Bearer ...".
 * - The refresh token lives in an HttpOnly cookie that JavaScript cannot read. It is
 *   sent only to /auth/refresh and /auth/logout (cookie path), which also need the
 *   X-Requested-With header (CSRF protection), hence withCredentials.
 * - On a 401 the client refreshes once and retries the request; if that fails the
 *   session-expired handler registered by the AuthProvider signs the user out.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: true,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
})

let accessToken = null
let refreshInFlight = null
let onSessionExpired = () => {}

export function setAccessToken(token) {
  accessToken = token || null
}

export function hasAccessToken() {
  return accessToken !== null
}

/** The AuthProvider registers what happens when the session cannot be renewed. */
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler ?? (() => {})
}

/**
 * Exchanges the refresh cookie for a new access token. Concurrent callers share one
 * request; a REFRESH_CONFLICT (another tab refreshed a moment ago) is retried once.
 */
export function refreshSession() {
  if (!refreshInFlight) {
    const attempt = () => api.post('/auth/refresh', null, { skipAuthRefresh: true })
    refreshInFlight = attempt()
      .catch((error) => {
        if (error?.code === 'REFRESH_CONFLICT') {
          return new Promise((resolve) => setTimeout(resolve, 300)).then(attempt)
        }
        throw error
      })
      .then(({ data }) => {
        setAccessToken(data.accessToken)
        return data
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

/**
 * Converts any Axios error into the shape of the backend's standard error body:
 * { status, code, message, fieldErrors: [{ field, message }] }
 */
export function toApiError(error) {
  if (error?.code && error?.status !== undefined && error?.fieldErrors) return error
  if (error.response) {
    const body = error.response.data ?? {}
    return {
      status: error.response.status,
      code: body.code ?? 'HTTP_ERROR',
      message: body.message ?? 'Something went wrong. Please try again.',
      fieldErrors: Array.isArray(body.fieldErrors) ? body.fieldErrors : [],
      retryAfter: Number(error.response.headers?.['retry-after']) || undefined,
    }
  }
  if (error.request) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return {
        status: 0,
        code: 'TIMEOUT_ERROR',
        message: 'The server took too long to respond. Try again in a moment; if this keeps happening, check the backend and database.',
        fieldErrors: [],
      }
    }
    return {
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Could not get a response from the API. It may be temporarily unavailable; try again in a moment.',
      fieldErrors: [],
    }
  }
  return { status: 0, code: 'CLIENT_ERROR', message: error.message, fieldErrors: [] }
}

/**
 * File downloads use responseType "blob", so an error body arrives as a Blob instead of JSON. Read it back into
 * JSON so the user sees the server's real message rather than a generic one.
 */
async function readBlobErrorBody(error) {
  const body = error?.response?.data
  if (typeof Blob === 'undefined' || !(body instanceof Blob)) return
  try {
    error.response.data = JSON.parse(await body.text())
  } catch {
    error.response.data = {}
  }
}

api.interceptors.request.use((config) => {
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    await readBlobErrorBody(error)
    const original = error.config
    const status = error.response?.status
    const method = original?.method?.toLowerCase()
    if (!error.response && original && ['get', 'head'].includes(method) && !original.retriedAfterNetworkError) {
      original.retriedAfterNetworkError = true
      await new Promise((resolve) => setTimeout(resolve, 500))
      return api(original)
    }
    if (status === 401 && original && !original.skipAuthRefresh && !original.retriedAfterRefresh) {
      original.retriedAfterRefresh = true
      try {
        await refreshSession()
        original.headers.Authorization = `Bearer ${accessToken}`
        return api(original)
      } catch {
        setAccessToken(null)
        onSessionExpired()
      }
    }
    return Promise.reject(toApiError(error))
  },
)
