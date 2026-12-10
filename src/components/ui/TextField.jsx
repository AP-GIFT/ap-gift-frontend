import { useId, useState } from 'react'
import { cn } from '../../utils/cn.js'
import { isSriLankanPhone, isValidEmail } from '../../utils/phone.js'

export default function TextField({ label, hint, error, required = false, className, id, ...inputProps }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [localError, setLocalError] = useState('')
  const hintId = hint ? `${inputId}-hint` : undefined
  const visibleError = error || localError
  const errorId = visibleError ? `${inputId}-error` : undefined
  const { type, onChange, onBlur, ...restInputProps } = inputProps

  function validateInput(value) {
    if (type !== 'tel' && type !== 'email') return ''
    if (!value.trim()) return required ? `Enter your ${type === 'tel' ? 'phone number' : 'email address'}.` : ''
    if (type === 'tel' && !isSriLankanPhone(value)) return 'Use 07XXXXXXXX or +947XXXXXXXX.'
    if (type === 'email' && !isValidEmail(value)) return 'Enter a valid email address.'
    return ''
  }

  function handleChange(event) {
    if (type === 'tel') {
      const input = event.currentTarget
      input.value = input.value.replace(/[^\d+()\s-]/g, '').replace(/(?!^)\+/g, '')
    }
    if (localError) setLocalError(validateInput(event.currentTarget.value))
    onChange?.(event)
  }

  function handleBlur(event) {
    setLocalError(validateInput(event.currentTarget.value))
    onBlur?.(event)
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-label text-ink">
        {label}
        {required && <span className="text-rose"> *</span>}
      </label>
      <input
        id={inputId}
        type={type}
        required={required}
        aria-invalid={visibleError ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        className={cn(
          'h-11 rounded-input border bg-surface px-4 text-body text-ink placeholder:text-muted',
          visibleError ? 'border-danger' : 'border-border focus:border-rose',
        )}
        {...restInputProps}
        onChange={handleChange}
        onBlur={handleBlur}
      />
      {hint && !visibleError && (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      )}
      {visibleError && (
        <p id={errorId} className="text-caption text-danger">
          {visibleError}
        </p>
      )}
    </div>
  )
}
