import { cn } from '../../utils/cn.js'

export default function EmptyState({ title, description, action, className }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <h3 className="text-xl font-semibold">{title}</h3>
      {description && <p className="max-w-md text-small text-muted">{description}</p>}
      {action}
    </div>
  )
}
