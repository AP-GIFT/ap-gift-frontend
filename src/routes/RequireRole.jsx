import { Navigate, Outlet, useLocation } from 'react-router'
import { Alert, Card, Spinner } from '../components/ui'
import { ROLES } from '../constants/roles.js'
import { PATHS } from '../constants/routes.js'
import { useAuth } from '../hooks/useAuth.js'

/**
 * Route guard for a role. Signed-out visitors go to the matching sign-in page and come
 * back afterwards. A signed-in user with the other role sees an explanation.
 *
 * Note: this only hides screens. The backend enforces every permission.
 */
export default function RequireRole({ role }) {
  const location = useLocation()
  const { status, user } = useAuth()

  if (status === 'loading') {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Spinner label="Checking your session" />
      </div>
    )
  }
  if (status !== 'authenticated') {
    const loginPath = role === ROLES.OWNER ? PATHS.OWNER_LOGIN : PATHS.LOGIN
    return <Navigate to={loginPath} replace state={{ from: location.pathname + location.search }} />
  }
  if (user.role !== role) {
    if (user.role === ROLES.OWNER) return <Navigate to={PATHS.OWNER_ROOT} replace />
    return (
      <Card className="mx-auto mt-12 max-w-xl">
        <h1 className="text-3xl">Owner area</h1>
        <Alert tone="warning" className="mt-4" title="This area is only for the shop owner">
          You are signed in with a customer account.
        </Alert>
      </Card>
    )
  }
  return <Outlet />
}
