import { Link } from 'react-router'
import { cn } from '../../../utils/cn.js'
import { availabilityOf, priceLabel } from '../utils/catalogFormat.js'
import ProductImage from './ProductImage.jsx'

const TONE_TEXT = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  accent: 'text-gold',
  neutral: 'text-muted',
}

/** Reusable product card (C01 featured, C02 catalog, C03 search, C04 related gifts). */
export default function ProductCard({ product, className }) {
  const availability = availabilityOf(product)
  const quote = product.pricingMode === 'QUOTATION_REQUIRED'
  const outOfStock = product.availability === 'OUT_OF_STOCK'
  const note = quote
    ? 'Ask the owner for a quote'
    : product.personalisable
      ? 'Personalised for you'
      : product.fulfilmentType === 'MADE_TO_ORDER'
        ? 'Prepared after you order'
        : 'Standard listed product'
  return (
    <article
      className={cn('flex h-full flex-col rounded-card border border-border bg-surface p-3 md:p-4', className)}
    >
      <Link to={`/products/${product.slug}`} className="block overflow-hidden rounded-input" tabIndex={-1}>
        <ProductImage image={product.image} alt={product.name} className="aspect-square w-full" />
      </Link>
      <p className="mt-4 text-caption font-semibold uppercase tracking-wide text-muted">{product.category?.name}</p>
      <h3 className="mt-1 text-body font-semibold text-ink">
        <Link to={`/products/${product.slug}`} className="hover:text-rose">
          {product.name}
        </Link>
      </h3>
      <p className="mt-1 text-small font-medium text-rose">{priceLabel(product)}</p>
      <div className="mt-auto pt-4">
        <p className={cn('text-caption', TONE_TEXT[availability.tone])}>
          <span aria-hidden="true">{availability.icon} </span>
          {availability.label}
        </p>
        <p className="mt-1 text-caption text-muted">{note}</p>
        <Link
          to={`/products/${product.slug}`}
          className="mt-4 flex h-10 items-center justify-center rounded-input border border-rose text-button text-rose hover:bg-rose-pale"
        >
          {outOfStock ? 'Request This Item' : 'View Details'}
        </Link>
      </div>
    </article>
  )
}

/** Card-shaped skeleton for loading states. */
export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex animate-pulse flex-col rounded-card border border-border bg-surface p-4">
      <div className="aspect-square w-full rounded-input bg-rose-pale" />
      <div className="mt-4 h-3 w-1/3 rounded bg-border" />
      <div className="mt-3 h-4 w-2/3 rounded bg-border" />
      <div className="mt-3 h-3 w-1/4 rounded bg-rose-pale" />
      <div className="mt-6 h-10 w-full rounded-input bg-cream" />
    </div>
  )
}

export function ProductGrid({ children, className }) {
  return <div className={cn('grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4', className)}>{children}</div>
}
