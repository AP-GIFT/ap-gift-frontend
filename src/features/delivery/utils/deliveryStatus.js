// Display labels and tones for Module 8 Part B. Figures and rules always come from the server.

export const DELIVERY_STATUS = {
  PENDING: { label: 'Not Scheduled', tone: 'neutral' },
  SCHEDULED: { label: 'Scheduled', tone: 'accent' },
  HANDED_TO_COURIER: { label: 'Handed to Courier', tone: 'info' },
  IN_TRANSIT: { label: 'In Transit', tone: 'info' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', tone: 'info' },
  DELAYED: { label: 'Delayed', tone: 'danger' },
  FAILED_ATTEMPT: { label: 'Delivery Attempt Failed', tone: 'danger' },
  DELIVERED: { label: 'Delivered', tone: 'success' },
  RETURNED: { label: 'Returned to Shop', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}
export const deliveryStatus = (s) => DELIVERY_STATUS[s] ?? { label: s ?? '—', tone: 'neutral' }

export const STATUS_OPTIONS = [{ value: '', label: 'All delivery statuses' }].concat(
  Object.entries(DELIVERY_STATUS).map(([value, { label }]) => ({ value, label })),
)

export const PAYMENT_STATUS_LABEL = {
  NOT_DUE: 'Not due yet',
  PENDING: 'Payment Pending',
  AWAITING_VERIFICATION: 'Awaiting Verification',
  PARTIALLY_PAID: 'Partially Paid',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
}

export const ORDER_STEPS = [
  { status: 'CONFIRMED', label: 'Order Confirmed', hint: 'The order passed stock, pricing and delivery checks.' },
  { status: 'PREPARING', label: 'Preparing', hint: 'AP Gift is preparing the gifts.' },
  { status: 'READY_FOR_DISPATCH', label: 'Ready for Dispatch', hint: 'The parcel was prepared for handover.' },
  { status: 'DISPATCHED', label: 'Dispatched', hint: 'The parcel left the shop.' },
  { status: 'COMPLETED', label: 'Delivered or Completed', hint: 'Delivered to the recipient.' },
]
export const CUSTOM_STEPS = [
  { status: 'SUBMITTED', label: 'Request Submitted', hint: 'Your custom request was received.' },
  { status: 'UNDER_REVIEW', label: 'Under Review', hint: 'AP Gift is reviewing your request.' },
  { status: 'AWAITING_CUSTOMER_ACCEPTANCE', label: 'Quotation Sent', hint: 'Waiting for your acceptance.' },
  ...ORDER_STEPS,
]

export const prettyStatus = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase().replaceAll('_', ' ') : '')
