import { cn } from '../../utils/cn.js'
import Spinner from './Spinner.jsx'

const VARIANTS = {
  primary: 'bg-rose text-white hover:bg-rose/90 disabled:bg-rose/50',
  secondary: 'bg-surface text-rose border border-rose hover:bg-rose-pale disabled:opacity-50',
  ghost: 'bg-transparent text-ink hover:bg-rose-pale disabled:opacity-50',
  danger: 'bg-danger text-white hover:bg-danger/90 disabled:opacity-50',
}

const SIZES = {
  md: 'h-11 px-5',
  sm: 'h-9 px-4',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-input text-button transition-colors disabled:cursor-not-allowed',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Spinner size="sm" label="" />}
      {children}
    </button>
  )
}
