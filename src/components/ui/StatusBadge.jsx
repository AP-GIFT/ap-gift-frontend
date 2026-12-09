import { cn } from '../../utils/cn.js'

const TONES = {
  neutral: 'bg-cream text-muted border-border',
  info: 'bg-rose-pale text-rose border-rose/20',
  success: 'bg-success-pale text-success border-success/20',
  warning: 'bg-warning-pale text-warning border-warning/20',
  danger: 'bg-danger-pale text-danger border-danger/20',
  accent: 'bg-cream text-gold border-gold/30',
}

/**
 * Small status label. Modules map their own status values to a tone; the text
 * itself always carries the meaning so colour is never the only signal.
 */
export default function StatusBadge({ tone = 'neutral', className, children }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-3 py-0.5 text-caption font-medium',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
