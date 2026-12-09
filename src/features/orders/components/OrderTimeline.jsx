import { formatDate } from '../../../utils/format.js'

/** Order activity timeline (newest first). `actor` is only present for the owner. */
export default function OrderTimeline({ entries = [] }) {
  if (entries.length === 0) return <p className="text-small text-muted">No activity yet.</p>
  return (
    <ol className="flex flex-col divide-y divide-border">
      {[...entries].reverse().map((e, i) => (
        <li key={`${e.at}-${i}`} className="py-3">
          <p className="text-caption text-muted">
            {formatDate(e.at, { dateStyle: 'medium', timeStyle: 'short' })}
            {e.actor && <span> · {e.actor.toLowerCase()}</span>}
          </p>
          <p className="text-small text-ink"><span className="font-semibold">{e.label}</span>{e.note && e.note !== e.label ? ` · ${e.note}` : ''}</p>
        </li>
      ))}
    </ol>
  )
}
