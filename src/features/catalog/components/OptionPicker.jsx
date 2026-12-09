import { cn } from '../../../utils/cn.js'

/**
 * Size or colour buttons (C04). Options that do not exist with the other chosen option, or that
 * inventory reports as out of stock, are disabled and say why.
 */
export default function OptionPicker({ label, options, value, onChange, isDisabled, disabledNote }) {
  if (options.length === 0) return null
  const blocked = options.filter((o) => isDisabled(o))
  return (
    <fieldset className="mt-6">
      <legend className="text-small text-ink">
        {label}
        {value ? ` · ${value}` : ''}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const disabled = isDisabled(option)
          const selected = option === value
          return (
            <button
              key={option}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => onChange(selected ? null : option)}
              className={cn(
                'min-w-24 rounded-input border px-4 py-2 text-left text-small',
                selected ? 'border-rose bg-rose-pale text-rose' : 'border-border bg-surface text-ink hover:border-rose',
                disabled && 'cursor-not-allowed text-muted line-through opacity-60 hover:border-border',
              )}
            >
              {selected && <span aria-hidden="true">✓ </span>}
              {option}
            </button>
          )
        })}
      </div>
      {blocked.length > 0 && disabledNote && <p className="mt-2 text-caption text-muted">{disabledNote(blocked)}</p>}
    </fieldset>
  )
}
