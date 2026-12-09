import { cn } from '../../utils/cn.js'

const SIZES = { sm: 'size-4 border-2', md: 'size-6 border-2', lg: 'size-10 border-[3px]' }

export default function Spinner({ size = 'md', label = 'Loading', className }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2', className)}>
      <span
        aria-hidden="true"
        className={cn('animate-spin rounded-full border-current border-t-transparent', SIZES[size])}
      />
      {label ? <span className="text-small text-muted">{label}</span> : <span className="sr-only">Loading</span>}
    </span>
  )
}
