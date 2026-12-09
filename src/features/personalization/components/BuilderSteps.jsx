import { cn } from '../../../utils/cn.js'

const STEPS = ['Choose Your Gifts', 'Personalize', 'Review Your Box', 'Add to Cart']

/** Four-step progress of the gift box builder (C05.1 to C05.4). */
export default function BuilderSteps({ current }) {
  return (
    <ol className="mt-8 grid grid-cols-2 gap-2 rounded-card bg-surface p-3 md:grid-cols-4">
      {STEPS.map((label, index) => {
        const step = index + 1
        const done = step < current
        return (
          <li key={label} aria-current={step === current ? 'step' : undefined}
            className={cn('rounded-input px-3 py-2 text-small', step === current ? 'bg-rose-pale text-rose' : 'text-muted')}>
            {done ? '✓ ' : `${step} `}{label}
          </li>
        )
      })}
    </ol>
  )
}
