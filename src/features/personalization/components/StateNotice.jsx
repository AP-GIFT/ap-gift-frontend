import { cn } from '../../../utils/cn.js'

const TONES = {
  success: { icon: '✓', title: 'text-success' },
  info: { icon: 'ⓘ', title: 'text-rose' },
  warning: { icon: '!', title: 'text-rose' },
}

/** Gift builder feedback card (C05.8 interaction states): symbol plus text, never colour alone. */
export default function StateNotice({ tone = 'info', title, children, action, className }) {
  const t = TONES[tone] ?? TONES.info
  return (
    <div role={tone === 'warning' ? 'alert' : 'status'} className={cn('rounded-card bg-rose-pale p-5', className)}>
      <p className={cn('text-body font-semibold', t.title)}>
        <span aria-hidden="true">{t.icon} </span>
        {title}
      </p>
      {children && <div className="mt-2 text-small text-ink">{children}</div>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
