import { cn } from '../../utils/cn.js'

/**
 * `as` sets the heading level; use 'h1' when the empty state is the whole page.
 * `image` is an optional decorative illustration shown above the title.
 */
export default function EmptyState({ title, description, action, className, image, as: Heading = 'h3' }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      {image && <img src={image} alt="" className="mb-2 w-56 max-w-full rounded-card" loading="lazy" />}
      <Heading className="text-xl font-semibold">{title}</Heading>
      {description && <p className="max-w-md text-small text-muted">{description}</p>}
      {action}
    </div>
  )
}
