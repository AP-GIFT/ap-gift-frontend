import { formatMoney } from '../../../utils/format.js'

/**
 * Customer-facing price breakdown of one quotation version (C18 and the owner's preview / summary).
 * Shows every item and charge so the total is never a surprise.
 */
export default function QuotationBreakdown({ quotation, compact = false }) {
  if (!quotation) return null
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-small">
      {!compact && quotation.items.map((i) => (
        <div key={i.lineNumber} className="contents">
          <dt className="text-muted">
            {i.title} × {i.quantity}{i.substitution ? ' (proposed)' : ''}
            {i.note && <span className="block text-caption">{i.note}</span>}
          </dt>
          <dd className="text-right text-ink">{formatMoney(i.lineTotal)}</dd>
        </div>
      ))}
      {compact && (
        <div className="contents">
          <dt className="text-muted">Product subtotal</dt>
          <dd className="text-right text-ink">{formatMoney(quotation.itemsSubtotal)}</dd>
        </div>
      )}
      {quotation.charges.map((c, idx) => (
        <div key={`${c.type}-${idx}`} className="contents">
          <dt className="text-muted">{c.label}</dt>
          <dd className="text-right text-ink">{formatMoney(c.amount)}</dd>
        </div>
      ))}
      <dt className="border-t border-border pt-3 font-semibold text-ink">Final quotation total</dt>
      <dd className="border-t border-border pt-3 text-right text-xl font-semibold text-ink">{formatMoney(quotation.total)}</dd>
    </dl>
  )
}
