// Order status labels and badge tones. Order, payment, delivery and design statuses are shown separately.
export const ORDER_STATUS = Object.freeze({
  SUBMITTED: { label: 'Submitted', tone: 'neutral' },
  UNDER_REVIEW: { label: 'Under Review', tone: 'info' },
  AWAITING_CUSTOMER_ACCEPTANCE: { label: 'Customer Approval Required', tone: 'warning' },
  CONFIRMED: { label: 'Confirmed', tone: 'success' },
  PREPARING: { label: 'Preparing', tone: 'info' },
  READY_FOR_DISPATCH: { label: 'Ready for Dispatch', tone: 'accent' },
  DISPATCHED: { label: 'Dispatched', tone: 'info' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
  DECLINED: { label: 'Declined', tone: 'danger' },
})

export const orderStatusOf = (status) => ORDER_STATUS[status] ?? { label: status ?? '-', tone: 'neutral' }

export const ORDER_TYPE_LABEL = { STANDARD: 'Standard order', CUSTOM: 'Custom request' }

export const ITEM_TYPE_LABEL = {
  PRODUCT: 'Ready-to-order gift',
  CUSTOMIZED_PRODUCT: 'Personalized product',
  QUOTATION_PRODUCT: 'Quotation product',
  GIFT_BOX: 'Gift box',
  SPECIAL_REQUEST: 'Special request',
}

export const PAYMENT_METHOD_LABEL = { COD: 'Cash on Delivery', BANK_TRANSFER: 'Bank Transfer', STRIPE: 'Card payment (test)' }

export const DESIGN_STATUS_LABEL = {
  AWAITING_DESIGN: 'Design in progress',
  AWAITING_CUSTOMER: 'Design Approval Required',
  CHANGES_REQUESTED: 'Changes requested',
  APPROVED: 'Design approved',
  CANCELLED: 'Closed',
}

/** Owner A03 tabs: each maps to list filters. */
export const OWNER_TABS = [
  { value: 'all', label: 'All Orders', params: {} },
  { value: 'standard', label: 'Standard Orders', params: { type: 'STANDARD' } },
  { value: 'custom', label: 'Custom Requests', params: { type: 'CUSTOM' } },
  { value: 'preparing', label: 'Preparing', params: { status: 'PREPARING' } },
  { value: 'ready', label: 'Ready for Dispatch', params: { status: 'READY_FOR_DISPATCH' } },
  { value: 'completed', label: 'Completed', params: { status: 'COMPLETED' } },
  { value: 'cancelled', label: 'Cancelled', params: { status: 'CANCELLED,DECLINED' } },
]

export function addressText(delivery) {
  if (!delivery) return ''
  return [delivery.addressLine1, delivery.addressLine2, delivery.city, delivery.district].filter(Boolean).join(', ')
}

export function deliveryDateText(date, kind) {
  if (!date) return '-'
  const d = new Date(`${date}T00:00:00`)
  const text = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return kind === 'CONFIRMED' ? `${text} · scheduled` : `${text} · requested`
}

/** A fresh idempotency key for one checkout submission. */
export function newCheckoutKey() {
  if (globalThis.crypto?.randomUUID) return `checkout-${globalThis.crypto.randomUUID()}`
  return `checkout-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}
