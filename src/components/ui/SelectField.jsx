import { useId } from 'react'
import { cn } from '../../utils/cn.js'

export default function SelectField({ label, error, required = false, className, id, options, ...props }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-label text-ink">
        {label}
        {required && <span className="text-rose"> *</span>}
      </label>
      <select
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        className={cn(
          'h-11 rounded-input border bg-surface px-4 text-body text-ink',
          error ? 'border-danger' : 'border-border focus:border-rose',
        )}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
      {error && <p className="text-caption text-danger">{error}</p>}
    </div>
  )
}
