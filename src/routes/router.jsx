import { createBrowserRouter } from 'react-router'
import { ROLES } from '../constants/roles.js'
import CustomerLayout from '../layouts/CustomerLayout.jsx'
import OwnerLayout from '../layouts/OwnerLayout.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import PlaceholderPage from '../pages/PlaceholderPage.jsx'
import SetupPage from '../pages/SetupPage.jsx'
import SignInPendingPage from '../pages/SignInPendingPage.jsx'
import RequireRole from './RequireRole.jsx'

/**
 * Route groups:
 *  - customer routes: public site under CustomerLayout
 *  - owner routes: /owner/* under OwnerLayout, behind the OWNER guard
 * Feature modules add their own child routes to the matching group.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <CustomerLayout />,
    children: [
      { index: true, element: <PlaceholderPage title="Customer site" /> },
      { path: 'setup', element: <SetupPage /> },
      { path: 'sign-in', element: <SignInPendingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/owner',
    element: <RequireRole role={ROLES.OWNER} />,
    children: [
      {
        element: <OwnerLayout />,
        children: [
          { index: true, element: <PlaceholderPage title="Owner dashboard" /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
