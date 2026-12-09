import { cn } from '../../../utils/cn.js'
import { STATUS_LABELS, dayOfMonth, longDate, monthLabel, monthWeeks } from '../utils/deliveryDates.js'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/**
 * AP4 / Delivery calendar (Figma C07). Presentational: renders one month of backend day statuses.
 * Unavailable dates are disabled and explained in the legend; the backend re-validates any choice.
 *
 * Props: month (any ISO date in the month), days (availability.days from the API), value (selected ISO date),
 * onSelect(iso), onMonthChange(delta), canGoBack, canGoForward, subtitle, footnote, loading.
 */
export default function DeliveryCalendar({
  month,
  days = [],
  value,
  onSelect,
  onMonthChange,
  canGoBack = true,
  canGoForward = true,
  subtitle = 'Choose an available delivery date',
  footnote,
  loading = false,
  className,
}) {
  const byDate = new Map(days.map((d) => [d.date, d]))
  const weeks = monthWeeks(month)
  const legend = buildLegend(days, month)

  return (
    <div className={cn('flex flex-col gap-4 rounded-card border border-border bg-surface p-6', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-2xl text-ink" aria-live="polite">{monthLabel(month)}</p>
          {subtitle && <p className="text-small text-muted">{subtitle}</p>}
        </div>
        {onMonthChange && (
          <div className="flex gap-1">
            <button type="button" aria-label="Previous month" disabled={!canGoBack || loading} onClick={() => onMonthChange(-1)}
              className="h-9 w-9 rounded-input border border-border text-ink hover:bg-rose-pale disabled:opacity-40">‹</button>
            <button type="button" aria-label="Next month" disabled={!canGoForward || loading} onClick={() => onMonthChange(1)}
              className="h-9 w-9 rounded-input border border-border text-ink hover:bg-rose-pale disabled:opacity-40">›</button>
          </div>
        )}
      </div>

      <div role="grid" aria-label={`Delivery dates, ${monthLabel(month)}`} aria-busy={loading || undefined} className={cn('flex flex-col gap-1', loading && 'opacity-60')}>
        <div role="row" className="grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d) => <div role="columnheader" key={d} className="py-2 text-center text-label text-ink">{d}</div>)}
        </div>
        {weeks.map((week, i) => (
          <div role="row" key={i} className="grid grid-cols-7 gap-1">
            {week.map((iso, j) => {
              if (!iso) return <div role="gridcell" key={j} />
              const day = byDate.get(iso)
              const available = Boolean(day?.available)
              const selected = iso === value
              const holiday = day?.status === 'PUBLIC_HOLIDAY'
              const reason = day ? (day.reason ? `${STATUS_LABELS[day.status]}: ${day.reason}` : STATUS_LABELS[day.status]) : 'Loading'
              return (
                <div role="gridcell" key={iso} aria-selected={selected || undefined}>
                  <button
                    type="button"
                    disabled={!available || !onSelect}
                    onClick={() => onSelect?.(iso)}
                    aria-label={`${longDate(iso)}${available ? ', available' : `, unavailable: ${reason}`}`}
                    title={available ? 'Available' : reason}
                    className={cn(
                      'w-full rounded-input py-2 text-center text-label transition-colors',
                      selected && 'bg-rose text-white',
                      !selected && available && 'bg-rose-pale text-ink hover:bg-rose/20',
                      !selected && !available && (holiday ? 'bg-gold-soft text-muted' : 'bg-cream text-muted'),
                      !available && 'cursor-not-allowed',
                    )}
                  >
                    {dayOfMonth(iso)}
                    {!available && day && <span aria-hidden="true">×</span>}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <p className="text-label text-ink">
        {value ? `${dayOfMonth(value)} · Selected  /  ` : ''}Dates without × · Available
      </p>
      {legend.length > 0 && (
        <ul className="text-small text-muted">
          {legend.map((item) => <li key={item.key}>× {item.dates}: {item.label}</li>)}
        </ul>
      )}
      {footnote && <p className="text-small text-muted">{footnote}</p>}
    </div>
  )
}

/** Groups this month's unavailable dates by reason, e.g. "× 6, 13, 20: Sunday – unavailable". */
function buildLegend(days, month) {
  const prefix = month.slice(0, 7)
  const groups = new Map()
  for (const day of days) {
    if (day.available || !day.date.startsWith(prefix) || day.status === 'PAST') continue
    const key = day.status === 'PUBLIC_HOLIDAY' && day.reason ? `${day.status}:${day.reason}` : day.status
    const label = day.status === 'PUBLIC_HOLIDAY' && day.reason ? `${day.reason} – public holiday, unavailable` : STATUS_LABELS[day.status]
    if (!groups.has(key)) groups.set(key, { key, label, list: [] })
    groups.get(key).list.push(dayOfMonth(day.date))
  }
  return [...groups.values()].map((g) => ({
    key: g.key,
    label: g.label,
    dates: compact(g.list),
  }))
}

/** [2, 3, 4, 9] -> "2–4, 9" */
function compact(numbers) {
  const parts = []
  let start = numbers[0]
  let prev = numbers[0]
  for (const n of [...numbers.slice(1), null]) {
    if (n === prev + 1) {
      prev = n
      continue
    }
    parts.push(start === prev ? `${start}` : `${start}–${prev}`)
    start = n
    prev = n
  }
  return parts.join(', ')
}
