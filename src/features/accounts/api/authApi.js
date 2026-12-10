import { api, refreshSession, setAccessToken } from '../../../services/api.js'

// Customer and owner authentication (backend Issue #2, /api/v1/auth and /api/v1/me).

// Non-secret hint that this browser had a session, so guests do not call /auth/refresh (and log a
// 401) on every page load. The refresh token itself stays in the HttpOnly cookie.
const SESSION_HINT = 'apg_has_session'
const hint = {
  set: () => { try { localStorage.setItem(SESSION_HINT, '1') } catch { /* storage unavailable */ } },
  clear: () => { try { localStorage.removeItem(SESSION_HINT) } catch { /* storage unavailable */ } },
  present: () => { try { return localStorage.getItem(SESSION_HINT) === '1' } catch { return true } },
}

export async function login({ identifier, password }) {
  const { data } = await api.post('/auth/login', { identifier, password }, { skipAuthRefresh: true })
  setAccessToken(data.accessToken)
  hint.set()
  return data
}

export async function register(payload) {
  const { data } = await api.post('/auth/register', payload, { skipAuthRefresh: true })
  setAccessToken(data.accessToken)
  hint.set()
  return data
}

/** Restores a session from the HttpOnly refresh cookie (page reload). */
export async function restoreSession() {
  if (!hint.present()) throw new Error('NO_SESSION')
  try {
    return await refreshSession()
  } catch (error) {
    hint.clear()
    throw error
  }
}

export async function logout() {
  try {
    await api.post('/auth/logout', null, { skipAuthRefresh: true })
  } finally {
    setAccessToken(null)
    hint.clear()
  }
}

export async function fetchCapabilities() {
  const { data } = await api.get('/auth/capabilities')
  return data
}

export async function requestPasswordReset(identifier) {
  const { data } = await api.post('/auth/password/forgot', { identifier }, { skipAuthRefresh: true })
  return data
}

export async function resetPassword({ token, newPassword }) {
  await api.post('/auth/password/reset', { token, newPassword }, { skipAuthRefresh: true })
}
