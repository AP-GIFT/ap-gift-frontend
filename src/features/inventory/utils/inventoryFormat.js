import { formatMoney } from '../../../utils/format.js'

/** Owner-facing stock states (Figma A07 badges). */
export const STOCK_STATUS = {
  IN_STOCK: { label: 'In Stock', tone: 'success' },
  LOW_STOCK: { label: 'Low Stock', tone: 'warning' },
  OUT_OF_STOCK: { label: 'Out of Stock', tone: 'danger' },
  FULLY_RESERVED: { label: 'Fully Reserved', tone: 'accent' },
  NOT_TRACKED: { label: 'Not Tracked', tone: 'neutral' },
}

export function stockStatusOf(row) {
  if (row.fullyReserved) return STOCK_STATUS.FULLY_RESERVED
  return STOCK_STATUS[row.stockStatus] ?? STOCK_STATUS.NOT_TRACKED
}

export const RECEIVING_STATUS = {
  PENDING_RECEIPT: { label: 'Pending Receipt', tone: 'accent' },
  PARTIALLY_RECEIVED: { label: 'Partially Received', tone: 'warning' },
  RECEIVED: { label: 'Received', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}

export const INCREASE_REASONS = [
  { value: 'OPENING_STOCK', label: 'Opening stock' },
  { value: 'COUNT_CORRECTION', label: 'Stock count correction' },
  { value: 'FOUND', label: 'Found stock' },
  { value: 'RETURNED_TO_STOCK', label: 'Returned to stock' },
  { value: 'OTHER', label: 'Other (explain in note)' },
]

export const DECREASE_REASONS = [
  { value: 'DAMAGED', label: 'Damaged' },
  { value: 'LOST', label: 'Lost' },
  { value: 'INTERNAL_USE', label: 'Internal use' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: 'COUNT_CORRECTION', label: 'Stock count correction' },
  { value: 'OTHER', label: 'Other (explain in note)' },
]

const REASON_LABELS = Object.fromEntries([...INCREASE_REASONS, ...DECREASE_REASONS].map((r) => [r.value, r.label]))

export const MOVEMENT_TYPES = {
  RECEIPT: 'Purchase receipt',
  ADJUSTMENT_IN: 'Adjustment (in)',
  ADJUSTMENT_OUT: 'Adjustment (out)',
  RESERVATION: 'Reserved for order',
  RELEASE: 'Reservation released',
  ISSUE: 'Issued for fulfilment',
}

export const reasonLabel = (reason) => (reason ? REASON_LABELS[reason] ?? reason : '')

export function signed(n) {
  if (!n) return '0'
  return n > 0 ? `+${n}` : String(n)
}

/** "LKR 13,000.00", or a dash for unknown (never zero). */
export function money(amount) {
  return amount === null || amount === undefined ? '—' : formatMoney(amount)
}

/** Payment information comes from Module 7. Null means finance is not connected yet. */
export function paymentLabel(payment) {
  if (!payment) return 'Finance not connected'
  return payment.status
    .toLowerCase()
    .split('_')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ')
}

export function newReceiptKey() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function errorMessage(error) {
  if (!error) return ''
  if (error.fieldErrors?.length) return error.fieldErrors.map((f) => `${f.field}: ${f.message}`).join(' · ')
  return error.message ?? 'Something went wrong.'
}

/** Records store the signed-in user id or "system"; this shop has one owner account. */
export const actorLabel = (createdBy) => (createdBy === 'system' ? 'System' : 'Owner')
