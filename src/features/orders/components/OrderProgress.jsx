import { cn } from '../../../utils/cn.js'

/** Lifecycle stages from the order view (`progress`). */
export default function OrderProgress({ stages = [] }) {
  return (
    <ol className="flex flex-wrap gap-x-2 gap-y-1 text-small" aria-label="Order progress">
      {stages.map((s, i) => (
        <li key={s.status} className={cn('flex items-center gap-2', s.current ? 'font-semibold text-rose' : s.reached ? 'text-ink' : 'text-muted')}>
          {i > 0 && <span aria-hidden="true" className="text-muted">→</span>}
          <span aria-current={s.current ? 'step' : undefined}>{s.label}</span>
        </li>
      ))}
    </ol>
  )
}
