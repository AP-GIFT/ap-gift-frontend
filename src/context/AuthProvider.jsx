import { useCallback, useEffect, useMemo, useState } from 'react'
import * as authApi from '../features/accounts/api/authApi.js'
import { setSessionExpiredHandler } from '../services/api.js'
import { AuthContext } from './authContext.js'

/**
 * Holds the signed-in user. On start it restores the session from the HttpOnly refresh
 * cookie (so a page reload keeps the user signed in without storing any token in the
 * browser). When a refresh fails, the user is signed out and `sessionExpired` is set so
 * the sign-in page can explain why.
 */
export default function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, sessionExpired: false })

  useEffect(() => {
    let active = true
    setSessionExpiredHandler(() => {
      if (active) setState({ status: 'anonymous', user: null, sessionExpired: true })
    })
    authApi
      .restoreSession()
      .then((data) => active && setState({ status: 'authenticated', user: data.user, sessionExpired: false }))
      .catch(() => active && setState({ status: 'anonymous', user: null, sessionExpired: false }))
    return () => {
      active = false
      setSessionExpiredHandler(null)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials)
    setState({ status: 'authenticated', user: data.user, sessionExpired: false })
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload)
    setState({ status: 'authenticated', user: data.user, sessionExpired: false })
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // The local session ends even if the server cannot be reached.
    }
    setState({ status: 'anonymous', user: null, sessionExpired: false })
  }, [])

  /** Ends the local session without calling the server (for example after a restore). */
  const endSession = useCallback((expired = true) => {
    setState({ status: 'anonymous', user: null, sessionExpired: expired })
  }, [])

  const updateUser = useCallback((user) => setState((s) => ({ ...s, user })), [])

  const value = useMemo(
    () => ({ ...state, login, register, logout, endSession, updateUser }),
    [state, login, register, logout, endSession, updateUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
