import { Link } from 'react-router'
import { money } from '../utils/cartFormat.js'

function Row({ label, value, strong }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-small">
      <span className={strong ? 'font-semibold text-ink' : 'text-muted'}>{label}</span>
      <span className={strong ? 'text-body font-semibold text-ink' : 'text-ink'}>{value}</span>
    </div>
  )
}

/** C06 order summary: known totals only; custom charges are shown as quotation required, never zero. */
export default function OrderSummary({ summary, authenticated }) {
  const hasStandard = summary.standardItemCount > 0
  const hasCustom = summary.customRequestCount > 0
  return (
    <aside className="rounded-card border border-border bg-surface p-5 lg:sticky lg:top-36">
      <h2 className="font-display text-2xl">Order summary</h2>
      <div className="mt-3 divide-y divide-border">
        {hasStandard && <Row label="Standard product subtotal" value={money(summary.standardSubtotal)} />}
        <Row label="Delivery charges" value="Calculated during checkout" />
        {hasStandard && <Row label="Known standard total" value={money(summary.knownStandardTotal)} strong />}
        {hasCustom && <Row label="Known custom item costs" value={money(summary.customKnownSubtotal)} />}
        {hasCustom && <Row label="Pending custom charges" value="Quotation required" />}
      </div>
      {hasCustom && <p className="mt-3 text-caption text-muted">The custom order total cannot be calculated yet. Pending: {summary.pendingCharges.join(', ')}.</p>}
      {summary.blockingIssueCount > 0 && (
        <p role="alert" className="mt-3 text-caption text-danger">! Fix the highlighted items before checkout.</p>
      )}
      <div className="mt-5 flex flex-col gap-3">
        {authenticated ? (
          <Link to="/checkout" aria-disabled={!summary.checkoutReady}
            className={summary.checkoutReady ? 'inline-flex h-11 items-center justify-center rounded-input bg-rose px-5 text-button text-white' : 'pointer-events-none inline-flex h-11 items-center justify-center rounded-input bg-rose/50 px-5 text-button text-white'}>
            Continue to Checkout
          </Link>
        ) : (
          <Link to="/login?next=/checkout" className="inline-flex h-11 items-center justify-center rounded-input bg-rose px-5 text-button text-white">Login to Checkout</Link>
        )}
        <Link to="/products" className="inline-flex h-11 items-center justify-center rounded-input border border-rose px-5 text-button text-rose">Continue Shopping</Link>
      </div>
      {!authenticated && <p className="mt-3 text-caption text-muted">Your cart is kept when you log in or register.</p>}
    </aside>
  )
}
