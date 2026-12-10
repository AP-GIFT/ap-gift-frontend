// Route paths shared by layouts and links. Modules add their own paths here when implemented.
export const PATHS = Object.freeze({
  HOME: '/',
  SETUP: '/setup',
  SIGN_IN_PENDING: '/sign-in',
  // Accounts (Module 1)
  LOGIN: '/login',
  REGISTER: '/register',
  VERIFY_PHONE: '/verify-phone',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  CONTACT: '/contact',
  ACCOUNT: '/account',
  ACCOUNT_PROFILE: '/account/profile',
  ACCOUNT_ADDRESSES: '/account/addresses',
  ACCOUNT_PASSWORD: '/account/password',
  ACCOUNT_ORDERS: '/account/orders', // Module 4 (C17)
  ACCOUNT_REQUESTS: '/account/requests', // integration slot: Module 5 (custom quotations)
  // Catalog (Module 2)
  PRODUCTS: '/products',
  SEARCH: '/search',
  OWNER_PRODUCTS: '/owner/products',
  OWNER_CATEGORIES: '/owner/products/categories',
  // Cart and personalization (Module 3)
  CART: '/cart',
  GIFT_BOX: '/gift-box',
  BULK_INQUIRY: '/bulk-inquiry',
  CHECKOUT: '/checkout', // Module 4 (C07 to C10)
  CHECKOUT_CONFIRMATION: '/checkout/confirmation',
  OWNER_ORDERS: '/owner/orders', // Module 4 (A03, A04)
  ACCOUNT_DESIGNS: '/account/designs',
  OWNER_DESIGNS: '/owner/designs',
  // Delivery, tracking and reports (Module 8)
  TRACKING: '/tracking',
  OWNER_DELIVERY: '/owner/delivery',
  OWNER_REPORTS: '/owner/reports',
  // Owner
  OWNER_ROOT: '/owner',
  OWNER_LOGIN: '/owner/login',
  OWNER_SETTINGS: '/owner/settings',
  OWNER_BACKUPS: '/owner/data',
})
