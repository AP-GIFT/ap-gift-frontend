import { cn } from '../../../utils/cn.js'

const STEPS = ['Delivery Details', 'Payment Method', 'Review Order']

/** C07 to C09 progress indicator. */
export default function CheckoutSteps({ current, onSelect }) {
  return (
    <ol className="mt-6 grid gap-2 rounded-card bg-surface p-2 sm:grid-cols-3" aria-label="Checkout progress">
      {STEPS.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label}>
            <button
              type="button"
              disabled={!done}
              onClick={() => onSelect?.(i)}
              aria-current={active ? 'step' : undefined}
              className={cn('w-full rounded-input px-3 py-2 text-left text-small',
                active ? 'bg-rose-pale text-rose' : done ? 'text-ink hover:bg-cream' : 'text-muted')}
            >
              {done ? '✓ ' : `${i + 1} · `}{label}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
