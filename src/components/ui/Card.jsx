import { cn } from '../../utils/cn.js'

/** Surface container. Use variant="feature" for large highlighted panels (28px radius). */
export default function Card({ as: Component = 'div', variant = 'default', className, children, ...props }) {
  return (
    <Component
      className={cn(
        'border border-border bg-surface p-6',
        variant === 'feature' ? 'rounded-feature' : 'rounded-card',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  )
}
