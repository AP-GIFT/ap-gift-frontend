import { isRouteErrorResponse, Link, useLocation, useRouteError } from 'react-router'
import { Button, EmptyState } from '../components/ui'

/**
 * Shown by the router when a page fails to render, in place of React Router's developer screen.
 * The surrounding layout (navigation) stays usable because every route carries this errorElement.
 */
export default function RouteErrorPage() {
  const error = useRouteError()
  const { pathname } = useLocation()
  const home = pathname.startsWith('/owner') ? '/owner' : '/'
  const notFound = isRouteErrorResponse(error) && error.status === 404

  if (import.meta.env.DEV && !notFound) console.error(error)

  return (
    <EmptyState
      as="h1"
      title={notFound ? 'Page not found' : 'Something went wrong on this page'}
      description={notFound
        ? 'The page you are looking for does not exist or has moved.'
        : 'Your last action may still have been saved. Reload the page to see the latest information.'}
      action={
        <div className="flex flex-wrap justify-center gap-3">
          {!notFound && <Button onClick={() => window.location.reload()}>Reload page</Button>}
          <Link to={home} className="inline-flex h-11 items-center text-label text-rose underline">
            {home === '/owner' ? 'Go to the dashboard' : 'Go to the home page'}
          </Link>
        </div>
      }
    />
  )
}
