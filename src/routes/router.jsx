import { createBrowserRouter } from 'react-router'
import { ROLES } from '../constants/roles.js'
import AccountLayout from '../features/accounts/layouts/AccountLayout.jsx'
import AccountOverviewPage from '../features/accounts/pages/AccountOverviewPage.jsx'
import AddressesPage from '../features/accounts/pages/AddressesPage.jsx'
import ChangePasswordPage from '../features/accounts/pages/ChangePasswordPage.jsx'
import ContactPoliciesPage from '../features/accounts/pages/ContactPoliciesPage.jsx'
import ForgotPasswordPage from '../features/accounts/pages/ForgotPasswordPage.jsx'
import LoginPage from '../features/accounts/pages/LoginPage.jsx'
import OwnerDataPage from '../features/accounts/pages/OwnerDataPage.jsx'
import OwnerLoginPage from '../features/accounts/pages/OwnerLoginPage.jsx'
import OwnerSettingsPage from '../features/accounts/pages/OwnerSettingsPage.jsx'
import PersonalInfoPage from '../features/accounts/pages/PersonalInfoPage.jsx'
import RegisterPage from '../features/accounts/pages/RegisterPage.jsx'
import ResetPasswordPage from '../features/accounts/pages/ResetPasswordPage.jsx'
import VerifyPhonePage from '../features/accounts/pages/VerifyPhonePage.jsx'
import CustomerLayout from '../layouts/CustomerLayout.jsx'
import OwnerLayout from '../layouts/OwnerLayout.jsx'
import IntegrationSlotPage from '../pages/IntegrationSlotPage.jsx'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import PlaceholderPage from '../pages/PlaceholderPage.jsx'
import SetupPage from '../pages/SetupPage.jsx'
import SignInPendingPage from '../pages/SignInPendingPage.jsx'
import RequireRole from './RequireRole.jsx'

/** Owner screens that other modules build. Each route shows an honest integration slot until then. */
const OWNER_SLOTS = [
  { path: 'orders', title: 'Orders', module: 'Module 4 (Checkout and Order Management)' },
  { path: 'products', title: 'Products and Categories', module: 'Module 2 (Product Catalog)' },
  { path: 'inventory', title: 'Inventory', module: 'Module 6 (Inventory, Purchases and Suppliers)' },
  { path: 'purchases', title: 'Purchases and Suppliers', module: 'Module 6 (Inventory, Purchases and Suppliers)' },
  { path: 'jobs', title: 'Customization and Outsourced Jobs', module: 'Module 5 (Custom Quotations and Outsourced Jobs)' },
  { path: 'payments', title: 'Payments', module: 'Module 7 (Payments, Expenses and Costing)' },
  { path: 'delivery', title: 'Delivery Management', module: 'Module 8 (Delivery, Tracking and Reporting)' },
  { path: 'expenses', title: 'Expenses', module: 'Module 7 (Payments, Expenses and Costing)' },
  { path: 'reports', title: 'Reports', module: 'Module 8 (Delivery, Tracking and Reporting)' },
]

/**
 * Route groups:
 *  - customer routes: public site under CustomerLayout (guest browsing needs no sign-in)
 *  - /account: customer-only area behind the CUSTOMER guard
 *  - /owner/login: public owner sign-in
 *  - /owner/*: owner dashboard behind the OWNER guard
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
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'contact', element: <ContactPoliciesPage /> },
      {
        element: <RequireRole role={ROLES.CUSTOMER} />,
        children: [
          { path: 'verify-phone', element: <VerifyPhonePage /> },
          {
            path: 'account',
            element: <AccountLayout />,
            children: [
              { index: true, element: <AccountOverviewPage /> },
              { path: 'profile', element: <PersonalInfoPage /> },
              { path: 'addresses', element: <AddressesPage /> },
              { path: 'password', element: <ChangePasswordPage /> },
              {
                path: 'orders',
                element: <IntegrationSlotPage title="My Orders" module="Module 4 (Checkout and Order Management)"
                  description="Your order history and tracking will appear here once the orders module is released." />,
              },
              {
                path: 'requests',
                element: <IntegrationSlotPage title="Custom Requests" module="Module 5 (Custom Quotations)"
                  description="Your custom quotation and bulk order requests will appear here once that module is released." />,
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  { path: '/owner/login', element: <OwnerLoginPage /> },
  {
    path: '/owner',
    element: <RequireRole role={ROLES.OWNER} />,
    children: [
      {
        element: <OwnerLayout />,
        children: [
          { index: true, element: <IntegrationSlotPage title="Owner Dashboard" module="Module 2 (Product Catalog and Owner Overview)" /> },
          { path: 'settings', element: <OwnerSettingsPage /> },
          { path: 'data', element: <OwnerDataPage /> },
          ...OWNER_SLOTS.map(({ path, title, module }) => ({
            path,
            element: <IntegrationSlotPage title={title} module={module} />,
          })),
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
