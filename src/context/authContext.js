import { createContext } from 'react'

/** Current session: { status: 'loading' | 'authenticated' | 'anonymous', user, ...actions }. */
export const AuthContext = createContext(null)
