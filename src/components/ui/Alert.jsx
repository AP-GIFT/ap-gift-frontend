import { cn } from '../../utils/cn.js'

const TONES = {
  info: 'bg-rose-pale border-rose/20 text-ink',
  success: 'bg-success-pale border-success/20 text-success',
  warning: 'bg-warning-pale border-warning/20 text-warning',
  error: 'bg-danger-pale border-danger/20 text-danger',
}

/** Inline feedback message for success, warnings and errors. */
export default function Alert({ tone = 'info', title, children, action, className }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex flex-col gap-1 rounded-input border p-4', TONES[tone], className)}
    >
      {title && <p className="text-label">{title}</p>}
      {children && <div className="text-small">{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
