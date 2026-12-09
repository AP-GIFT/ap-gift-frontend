import { Navigate, Outlet, useLocation } from 'react-router'
import { PATHS } from '../constants/routes.js'

/**
 * Route guard infrastructure. Authentication does not exist yet (Issue #2), so
 * this guard always treats the visitor as signed out and redirects. Issue #2
 * replaces `currentUser` with the real session from the auth context.
 *
 * Note: this only hides screens. The backend must still enforce every permission.
 */
export default function RequireRole({ role }) {
  const location = useLocation()
  const currentUser = null

  if (!currentUser || currentUser.role !== role) {
    return <Navigate to={PATHS.SIGN_IN_PENDING} replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
