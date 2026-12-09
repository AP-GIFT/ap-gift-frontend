import { cn } from '../../utils/cn.js'

/**
 * Pill tabs (Figma A14 settings tabs). Controlled: pass the active value and onChange.
 * Each tab: { value, label }.
 */
export default function Tabs({ tabs, value, onChange, label, className }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('flex flex-wrap gap-2 rounded-card border border-border bg-surface p-2', className)}
    >
      {tabs.map((tab) => {
        const selected = tab.value === value
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            id={`tab-${tab.value}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.value}`}
            onClick={() => onChange(tab.value)}
            className={cn(
              'rounded-input px-4 py-2 text-label transition-colors',
              selected ? 'bg-rose-pale text-ink' : 'text-ink hover:bg-cream',
            )}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}
