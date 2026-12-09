import { useContext } from 'react'
import { AuthContext } from '../context/authContext.js'

/** Access the signed-in user and the login/logout actions. Must be inside <AuthProvider>. */
export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}
