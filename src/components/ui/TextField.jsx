import { useId } from 'react'
import { cn } from '../../utils/cn.js'

export default function TextField({ label, hint, error, required = false, className, id, ...inputProps }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-label text-ink">
        {label}
        {required && <span className="text-rose"> *</span>}
      </label>
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={cn(
          'h-11 rounded-input border bg-surface px-4 text-body text-ink placeholder:text-muted',
          error ? 'border-danger' : 'border-border focus:border-rose',
        )}
        {...inputProps}
      />
      {hint && !error && (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-caption text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
