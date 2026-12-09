import { Navigate } from 'react-router'
import { PATHS } from '../constants/routes.js'

/** Old foundation route (/sign-in). Sign-in now lives at /login. */
export default function SignInPendingPage() {
  return <Navigate to={PATHS.LOGIN} replace />
}
