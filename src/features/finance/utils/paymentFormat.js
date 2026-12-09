// Display rules for Module 7 payment data. Money arrives as decimal strings and is never recalculated here.

/** Payment status labels and badge tones. Payment status is always shown separately from order status. */
export const PAYMENT_STATUS = {
  NOT_DUE: { label: 'Not Due Yet', tone: 'neutral', note: 'No payment is requested before you accept the final quotation.' },
  PENDING: { label: 'Payment Pending', tone: 'warning', note: 'Payment has not been received yet.' },
  AWAITING_VERIFICATION: {
    label: 'Awaiting Verification',
    tone: 'info',
    note: 'AP Gift will verify your receipt manually. This is not a payment confirmation.',
  },
  PARTIALLY_PAID: { label: 'Partially Paid', tone: 'accent', note: 'Part of the amount has been verified.' },
  PAID: { label: 'Paid', tone: 'success', note: 'Payment verified by AP Gift.' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral', note: 'No payment is due for this order.' },
}

export const PROOF_STATUS = {
  SUBMITTED: { label: 'Awaiting Verification', tone: 'info' },
  VERIFIED: { label: 'Verified', tone: 'success' },
  REJECTED: { label: 'Not Accepted', tone: 'danger' },
}

export const paymentStatusOf = (status) => PAYMENT_STATUS[status] ?? { label: status ?? 'Unknown', tone: 'neutral', note: '' }

export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024

/** Client-side receipt check (the server re-checks the real file type). Returns a message or null. */
export function receiptProblem(file) {
  if (!file) return 'Choose your payment receipt.'
  if (!RECEIPT_TYPES.includes(file.type)) return 'Upload a JPG, PNG, WebP or PDF file.'
  if (file.size > RECEIPT_MAX_BYTES) return 'The file is larger than 5 MB.'
  return null
}

/** Positive LKR amount with at most two decimals, as a string (no floating point maths). */
export function amountProblem(value) {
  const v = String(value ?? '').trim()
  if (!v) return 'Enter the amount you transferred.'
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(v)) return 'Enter an amount like 6900 or 6900.50.'
  if (/^0+(\.0+)?$/.test(v)) return 'The amount must be more than zero.'
  return null
}

/** Today in Asia/Colombo as YYYY-MM-DD, used as the latest allowed payment date. */
export function todayInColombo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())
}

/** Stable key for one submission attempt. */
export function newIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() ?? `proof-${Date.now()}-${Math.random().toString(36).slice(2)}`
}
