import StatusBadge from '../ui/StatusBadge.jsx'

const STATES = {
  IN_STOCK: { label: 'In Stock', tone: 'success' },
  LOW_STOCK: { label: 'Low Stock', tone: 'warning' },
  OUT_OF_STOCK: { label: 'Out of Stock', tone: 'danger' },
  FULLY_RESERVED: { label: 'Fully Reserved', tone: 'accent' },
  NOT_TRACKED: { label: 'Not Tracked', tone: 'neutral' },
  MADE_TO_ORDER: { label: 'Made to Order', tone: 'accent' },
  UNKNOWN: { label: 'Not Connected', tone: 'neutral' },
}

/**
 * Reusable stock availability indicator (Module 6). Pass the stock status from the inventory or catalog API and,
 * on owner screens only, the available quantity. Text always carries the meaning, not just colour.
 */
export default function StockIndicator({ status, available, fullyReserved = false, className }) {
  const state = (fullyReserved ? STATES.FULLY_RESERVED : STATES[status]) ?? STATES.UNKNOWN
  return (
    <StatusBadge tone={state.tone} className={className}>
      {state.label}
      {available !== undefined && available !== null && status !== 'NOT_TRACKED' ? ` · ${available}` : ''}
    </StatusBadge>
  )
}
