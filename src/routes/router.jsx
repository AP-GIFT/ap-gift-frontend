import { createBrowserRouter, Navigate } from 'react-router'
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
import CatalogPage from '../features/catalog/pages/CatalogPage.jsx'
import HomePage from '../features/catalog/pages/HomePage.jsx'
import ProductDetailPage from '../features/catalog/pages/ProductDetailPage.jsx'
import OwnerCategoriesPage from '../features/catalog/owner/OwnerCategoriesPage.jsx'
import OwnerDashboardPage from '../features/catalog/owner/OwnerDashboardPage.jsx'
import OwnerProductsPage from '../features/catalog/owner/OwnerProductsPage.jsx'
import ProductEditorPage from '../features/catalog/owner/ProductEditorPage.jsx'
import OwnerInventoryPage from '../features/inventory/pages/OwnerInventoryPage.jsx'
import OwnerPurchasesPage from '../features/inventory/pages/OwnerPurchasesPage.jsx'
import OwnerSuppliersPage from '../features/inventory/pages/OwnerSuppliersPage.jsx'
import PurchaseDetailPage from '../features/inventory/pages/PurchaseDetailPage.jsx'
import PurchaseEditorPage from '../features/inventory/pages/PurchaseEditorPage.jsx'
import SupplierDetailPage from '../features/inventory/pages/SupplierDetailPage.jsx'
import CustomerLayout from '../layouts/CustomerLayout.jsx'
import OwnerLayout from '../layouts/OwnerLayout.jsx'
import '../features/personalization/index.js'
import OwnerDesignDetailPage from '../features/personalization/owner/OwnerDesignDetailPage.jsx'
import OwnerDesignsPage from '../features/personalization/owner/OwnerDesignsPage.jsx'
import BulkInquiryPage from '../features/personalization/pages/BulkInquiryPage.jsx'
import CartPage from '../features/personalization/pages/CartPage.jsx'
import DesignReviewPage from '../features/personalization/pages/DesignReviewPage.jsx'
import GiftBoxBuilderPage from '../features/personalization/pages/GiftBoxBuilderPage.jsx'
import MyDesignsPage from '../features/personalization/pages/MyDesignsPage.jsx'
import SpecialRequestPage from '../features/personalization/pages/SpecialRequestPage.jsx'
import CheckoutPage from '../features/orders/pages/CheckoutPage.jsx'
import CustomerOrdersPage from '../features/orders/pages/CustomerOrdersPage.jsx'
import MyOrdersPage from '../features/orders/pages/MyOrdersPage.jsx'
import OrderConfirmationPage from '../features/orders/pages/OrderConfirmationPage.jsx'
import OrderDetailsPage from '../features/orders/pages/OrderDetailsPage.jsx'
import OwnerOrderDetailPage from '../features/orders/owner/OwnerOrderDetailPage.jsx'
import OwnerOrdersPage from '../features/orders/owner/OwnerOrdersPage.jsx'
import { OwnerExpensesPage, OwnerOrderPaymentPage, OwnerPaymentsPage } from '../features/finance'
import JobDetailPage from '../features/quotations/owner/JobDetailPage.jsx'
import OwnerJobsPage from '../features/quotations/owner/OwnerJobsPage.jsx'
import OwnerQuotationPage from '../features/quotations/owner/OwnerQuotationPage.jsx'
import ServiceProvidersPage from '../features/quotations/owner/ServiceProvidersPage.jsx'
import QuotationReviewPage from '../features/quotations/pages/QuotationReviewPage.jsx'
import { OwnerDeliveriesPage, OwnerReportsPage, TrackingPage } from '../features/delivery'
import NotFoundPage from '../pages/NotFoundPage.jsx'
import RouteErrorPage from '../pages/RouteErrorPage.jsx'
import RequireRole from './RequireRole.jsx'

/** Gives every route an errorElement, so a render error replaces only the failing page, not its layout. */
function withErrorElements(routes) {
  return routes.map((route) => ({
    errorElement: <RouteErrorPage />,
    ...route,
    ...(route.children && { children: withErrorElements(route.children) }),
  }))
}

/**
 * Route groups:
 *  - customer routes: public site under CustomerLayout (guest browsing needs no sign-in)
 *  - /account: customer-only area behind the CUSTOMER guard
 *  - /owner/login: public owner sign-in
 *  - /owner/*: owner dashboard behind the OWNER guard
 * Feature modules add their own child routes to the matching group.
 */
export const router = createBrowserRouter(withErrorElements([
  {
    path: '/',
    element: <CustomerLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'products', element: <CatalogPage /> },
      { path: 'search', element: <CatalogPage /> },
      { path: 'products/:slug', element: <ProductDetailPage /> },
      { path: 'sign-in', element: <Navigate to="/login" replace /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'contact', element: <ContactPoliciesPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'gift-box', element: <GiftBoxBuilderPage step="choose" /> },
      { path: 'gift-box/personalize', element: <GiftBoxBuilderPage step="personalize" /> },
      { path: 'gift-box/review', element: <GiftBoxBuilderPage step="review" /> },
      { path: 'gift-box/special-request', element: <SpecialRequestPage /> },
      { path: 'bulk-inquiry', element: <BulkInquiryPage /> },
      { path: 'tracking', element: <TrackingPage /> },
      { path: 'tracking/:reference', element: <TrackingPage /> },
      {
        element: <RequireRole role={ROLES.CUSTOMER} />,
        children: [
          { path: 'verify-phone', element: <VerifyPhonePage /> },
          { path: 'checkout', element: <CheckoutPage /> },
          { path: 'checkout/confirmation', element: <OrderConfirmationPage /> },
          { path: 'my-orders', element: <CustomerOrdersPage /> },
          { path: 'my-orders/:reference', element: <OrderDetailsPage standalone /> },
          {
            path: 'account',
            element: <AccountLayout />,
            children: [
              { index: true, element: <AccountOverviewPage /> },
              { path: 'profile', element: <PersonalInfoPage /> },
              { path: 'addresses', element: <AddressesPage /> },
              { path: 'password', element: <ChangePasswordPage /> },
              { path: 'designs', element: <MyDesignsPage /> },
              { path: 'designs/:id', element: <DesignReviewPage /> },
              { path: 'orders', element: <MyOrdersPage /> },
              { path: 'orders/:reference', element: <OrderDetailsPage /> },
              { path: 'requests', element: <Navigate to="/account/orders?type=CUSTOM" replace /> },
              { path: 'requests/:reference', element: <QuotationReviewPage /> },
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
          { index: true, element: <OwnerDashboardPage /> },
          { path: 'products', element: <OwnerProductsPage /> },
          { path: 'designs', element: <OwnerDesignsPage /> },
          { path: 'designs/:id', element: <OwnerDesignDetailPage /> },
          { path: 'products/new', element: <ProductEditorPage /> },
          { path: 'products/categories', element: <OwnerCategoriesPage /> },
          { path: 'products/:id', element: <ProductEditorPage /> },
          { path: 'orders', element: <OwnerOrdersPage /> },
          { path: 'orders/:reference', element: <OwnerOrderDetailPage /> },
          { path: 'orders/:reference/quotation', element: <OwnerQuotationPage /> },
          { path: 'jobs', element: <OwnerJobsPage /> },
          { path: 'jobs/providers', element: <ServiceProvidersPage /> },
          { path: 'jobs/:id', element: <JobDetailPage /> },
          { path: 'inventory', element: <OwnerInventoryPage /> },
          { path: 'purchases', element: <OwnerPurchasesPage /> },
          { path: 'purchases/new', element: <PurchaseEditorPage /> },
          { path: 'purchases/suppliers', element: <OwnerSuppliersPage /> },
          { path: 'purchases/suppliers/:id', element: <SupplierDetailPage /> },
          { path: 'purchases/:id', element: <PurchaseDetailPage /> },
          { path: 'purchases/:id/edit', element: <PurchaseEditorPage /> },
          { path: 'payments', element: <OwnerPaymentsPage /> },
          { path: 'payments/orders/:reference', element: <OwnerOrderPaymentPage /> },
          { path: 'expenses', element: <OwnerExpensesPage /> },
          { path: 'settings', element: <OwnerSettingsPage /> },
          { path: 'data', element: <OwnerDataPage /> },
          { path: 'delivery', element: <OwnerDeliveriesPage /> },
          { path: 'reports', element: <OwnerReportsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]))
