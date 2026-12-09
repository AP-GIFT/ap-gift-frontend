import { cn } from '../../../utils/cn.js'

/** − value + control used in the cart, gift box and product page (C05.8 quantity state). */
export default function QuantityStepper({ value, onChange, min = 1, max = 20, disabled = false, label = 'Quantity', className }) {
  return (
    <div className={cn('inline-flex h-10 items-center rounded-input border border-border bg-surface', className)}>
      <button
        type="button"
        className="h-full px-3 text-ink disabled:opacity-40"
        aria-label={`Decrease ${label.toLowerCase()}`}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
      >
        −
      </button>
      <span className="w-10 text-center text-small" aria-live="polite" aria-label={label}>{value}</span>
      <button
        type="button"
        className="h-full px-3 text-ink disabled:opacity-40"
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        +
      </button>
    </div>
  )
}
