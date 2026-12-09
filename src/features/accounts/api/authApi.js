import { api, refreshSession, setAccessToken } from '../../../services/api.js'

// Customer and owner authentication (backend Issue #2, /api/v1/auth and /api/v1/me).

export async function login({ identifier, password }) {
  const { data } = await api.post('/auth/login', { identifier, password }, { skipAuthRefresh: true })
  setAccessToken(data.accessToken)
  return data
}

export async function register(payload) {
  const { data } = await api.post('/auth/register', payload, { skipAuthRefresh: true })
  setAccessToken(data.accessToken)
  return data
}

/** Restores a session from the HttpOnly refresh cookie (page reload). */
export async function restoreSession() {
  return refreshSession()
}

export async function logout() {
  try {
    await api.post('/auth/logout', null, { skipAuthRefresh: true })
  } finally {
    setAccessToken(null)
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
