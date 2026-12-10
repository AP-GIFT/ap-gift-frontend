// Display labels for Module 7 Part B. Figures come from the server and are never recalculated here.
import { todayInColombo } from './paymentFormat.js'

export const PAYOUT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK_TRANSFER', label: 'Bank transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'CARD', label: 'Card' },
  { value: 'OTHER', label: 'Other' },
]
export const payoutLabel = (v) => PAYOUT_METHODS.find((m) => m.value === v)?.label ?? v

export const CUSTOMER_METHODS = [
  { value: 'COD', label: 'Cash on Delivery' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'STRIPE', label: 'Card payment (test)' },
]
export const customerMethodLabel = (v) => CUSTOMER_METHODS.find((m) => m.value === v)?.label ?? v

export const PAYABLE_STATUS = {
  NOT_PAID: { label: 'Not Paid', tone: 'warning' },
  PARTIALLY_PAID: { label: 'Partially Paid', tone: 'accent' },
  PAID: { label: 'Paid', tone: 'success' },
  NOT_APPLICABLE: { label: 'Not Applicable', tone: 'neutral' },
  CREDIT_DUE: { label: 'Credit Due from Supplier', tone: 'danger' },
}

export const COST_STATUS = {
  ACTUAL: { label: 'Actual', tone: 'success' },
  ESTIMATED: { label: 'Estimated', tone: 'accent' },
  NOT_RECORDED: { label: 'Not Recorded', tone: 'warning' },
  NOT_APPLICABLE: { label: 'Not Applicable', tone: 'neutral' },
}

export const percent = (v) => (v == null ? '—' : `${v}%`)

export { todayInColombo }
