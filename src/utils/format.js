import { BUSINESS_TIME_ZONE, CURRENCY } from '../constants/config.js'

/**
 * Formats a money amount for display. The API sends money as decimal strings
 * (for example "1250.00") so values stay exact; never do arithmetic on the
 * formatted result. Returns an empty string for null/undefined, because an
 * unknown price must never be shown as zero.
 */
export function formatMoney(amount) {
  if (amount === null || amount === undefined || amount === '') return ''
  const value = Number(amount)
  if (Number.isNaN(value)) return ''
  return new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: CURRENCY,
    minimumFractionDigits: 2,
  }).format(value)
}

/** Formats an ISO date (YYYY-MM-DD) or timestamp in the business time zone. */
export function formatDate(value, options = { dateStyle: 'medium' }) {
  if (!value) return ''
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00+05:30`) : new Date(value)
  return new Intl.DateTimeFormat('en-LK', { timeZone: BUSINESS_TIME_ZONE, ...options }).format(date)
}
