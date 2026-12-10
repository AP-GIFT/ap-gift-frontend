// ISO business dates (YYYY-MM-DD, Asia/Colombo) handled as plain calendar dates in UTC, so the browser's
// own time zone never shifts a delivery date.

const toUtc = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}
const toIso = (date) => date.toISOString().slice(0, 10)

export const addDays = (iso, days) => {
  const date = toUtc(iso)
  date.setUTCDate(date.getUTCDate() + days)
  return toIso(date)
}
export const monthStart = (iso) => `${iso.slice(0, 7)}-01`
export const monthEnd = (iso) => {
  const date = toUtc(monthStart(iso))
  date.setUTCMonth(date.getUTCMonth() + 1)
  date.setUTCDate(0)
  return toIso(date)
}
export const addMonths = (iso, months) => {
  const date = toUtc(monthStart(iso))
  date.setUTCMonth(date.getUTCMonth() + months)
  return toIso(date)
}
/** 0 = Monday ... 6 = Sunday (Figma calendar starts on Monday). */
export const weekdayIndex = (iso) => (toUtc(iso).getUTCDay() + 6) % 7
export const dayOfMonth = (iso) => Number(iso.slice(8, 10))
export const monthLabel = (iso) =>
  new Intl.DateTimeFormat('en-LK', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toUtc(iso))
export const longDate = (iso) =>
  iso ? new Intl.DateTimeFormat('en-LK', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toUtc(iso)) : ''
export const shortDate = (iso) =>
  iso ? new Intl.DateTimeFormat('en-LK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toUtc(iso)) : ''

/** Weeks (arrays of 7 ISO dates or null) covering the month of the given date. */
export function monthWeeks(iso) {
  const start = monthStart(iso)
  const end = monthEnd(iso)
  const cells = Array(weekdayIndex(start)).fill(null)
  for (let d = start; d <= end; d = addDays(d, 1)) cells.push(d)
  while (cells.length % 7) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

/** Short legend labels per backend DayStatus (Figma C07 legend wording). */
export const STATUS_LABELS = {
  PAST: 'Date has passed',
  ORDER_DATE: 'Order date – unavailable',
  LEAD_TIME: 'Minimum preparation time required',
  SUNDAY: 'Sunday – unavailable',
  SATURDAY_CLOSED: 'Saturday deliveries are off',
  PUBLIC_HOLIDAY: 'Public holiday – unavailable',
  BLOCKED: 'Blocked by shop',
  BEYOND_HORIZON: 'Too far ahead to book',
}

/**
 * Non-working days under the owner's delivery settings, e.g. "Sundays, public holidays and dates blocked by the
 * shop". Missing flags (older API) count as closed, matching the backend defaults.
 */
export function nonWorkingDaysText(rules) {
  const parts = []
  if (!rules?.sundayDeliveries) parts.push('Sundays')
  if (!rules?.publicHolidayDeliveries) parts.push('public holidays')
  if (rules && !rules.saturdayDeliveries) parts.push('Saturdays')
  parts.push('dates blocked by the shop')
  return parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}
