import { useId, useState } from 'react'
import { cn } from '../../utils/cn.js'

/** Password input with a Show/Hide toggle (Figma C13 "Show Password", A01 "Show"). */
export default function PasswordField({ label, hint, error, required = false, className, id, ...inputProps }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [visible, setVisible] = useState(false)
  const hintId = hint ? `${inputId}-hint` : undefined
  const errorId = error ? `${inputId}-error` : undefined

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-label text-ink">
        {label}
        {required && <span className="text-rose"> *</span>}
      </label>
      <div
        className={cn(
          'flex h-11 items-center rounded-input border bg-surface pr-2 focus-within:border-rose',
          error ? 'border-danger' : 'border-border',
        )}
      >
        <input
          id={inputId}
          type={visible ? 'text' : 'password'}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
          className="h-full min-w-0 flex-1 rounded-input bg-transparent px-4 text-body text-ink outline-none placeholder:text-muted"
          {...inputProps}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-controls={inputId}
          aria-pressed={visible}
          className="rounded-input px-2 py-1 text-button text-rose hover:bg-rose-pale"
        >
          {visible ? 'Hide' : 'Show'}
          <span className="sr-only"> password</span>
        </button>
      </div>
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
