import { formatDate, formatMoney } from '../../../utils/format.js'
import QuotationStatusBadge from './QuotationStatusBadge.jsx'

/** Every quotation version, newest first. Earlier versions are read-only records. */
export default function QuotationHistory({ quotations, selectedId, onSelect, title = 'Quotation history' }) {
  if (!quotations?.length) return null
  return (
    <section>
      <h3 className="text-xl">{title}</h3>
      <ul className="mt-2 flex flex-col divide-y divide-border text-small">
        {quotations.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div>
              <p className="font-semibold text-ink">Version {q.versionNumber} · {formatMoney(q.total)}</p>
              <p className="text-caption text-muted">
                {q.sentAt ? `Sent ${formatDate(q.sentAt)}` : 'Not sent'}
                {q.validUntil ? ` · valid until ${formatDate(q.validUntil)}` : ''}
                {q.decision ? ` · ${q.decision.decision.replace('_', ' ').toLowerCase()} ${formatDate(q.decision.decidedAt)}` : ''}
              </p>
              {q.decision?.message && <p className="text-caption text-muted">Customer: “{q.decision.message}”</p>}
            </div>
            <div className="flex items-center gap-2">
              <QuotationStatusBadge status={q.displayStatus} />
              {onSelect && (
                <button type="button" className="text-caption text-rose underline-offset-2 hover:underline" onClick={() => onSelect(q.id)} aria-pressed={selectedId === q.id}>
                  {selectedId === q.id ? 'Viewing' : 'View'}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
