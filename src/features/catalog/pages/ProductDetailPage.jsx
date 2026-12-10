import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Button, Spinner } from '../../../components/ui'
import { cn } from '../../../utils/cn.js'
import { fetchProduct, fetchProducts } from '../api/catalogApi.js'
import OptionPicker from '../components/OptionPicker.jsx'
import ProductCard, { ProductGrid } from '../components/ProductCard.jsx'
import ProductGallery from '../components/ProductGallery.jsx'
import { useRemote } from '../hooks/useRemote.js'
import ProductDetailSlot from '../components/ProductDetailSlot.jsx'
import { AVAILABILITY, FIELD_TYPES, availabilityOf, formatPrice, preparationText, priceLabel } from '../utils/catalogFormat.js'

const TONE_TEXT = { success: 'text-success', warning: 'text-warning', danger: 'text-danger', accent: 'text-gold', neutral: 'text-muted' }

function findVariant(product, size, color) {
  const needSize = product.sizes.length > 0
  const needColor = product.colors.length > 0
  if ((needSize && !size) || (needColor && !color)) return null
  return product.variants.find((v) => (!needSize || v.size === size) && (!needColor || v.color === color)) ?? null
}

/** Shown until Module 3 registers its purchase component: says plainly that ordering opens later. */
function PurchaseFallback({ product, quantity, setQuantity }) {
  const quote = product.pricingMode === 'QUOTATION_REQUIRED'
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <span className="text-small">Quantity</span>
        <div className="flex items-center rounded-input border border-border bg-surface">
          <button type="button" className="px-3 py-2" aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))}>−</button>
          <span className="w-8 text-center text-small" aria-live="polite">{quantity}</span>
          <button type="button" className="px-3 py-2" aria-label="Increase quantity" onClick={() => setQuantity(Math.min(99, quantity + 1))}>+</button>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Button disabled title="The cart opens with the next release">{quote ? 'Request a Quote' : 'Add to Cart'}</Button>
        <Button variant="secondary" disabled>{quote ? 'Ask on WhatsApp' : 'Buy Now'}</Button>
      </div>
      {product.giftBoxEligible && <Button variant="secondary" disabled className="mt-3 w-full">Add to Gift Box</Button>}
      <p className="mt-2 text-caption text-muted">Online ordering is coming soon. Contact us to order this gift today.</p>
    </div>
  )
}

/** C04 Product Details (desktop 14:710, mobile 14:1435): gallery, options, price, availability and slots. */
export default function ProductDetailPage() {
  const { slug } = useParams()
  const { data: product, error, loading, reload } = useRemote(() => fetchProduct(slug), `product:${slug}`)
  const related = useRemote(
    () => (product ? fetchProducts({ category: product.category.slug, size: 5 }) : Promise.resolve(null)),
    `related:${product?.id}`,
  )
  const [choice, setChoice] = useState({ key: slug, size: null, color: null, quantity: 1 })
  const state = choice.key === slug ? choice : { key: slug, size: null, color: null, quantity: 1 }
  const set = (changes) => setChoice({ ...state, ...changes })

  const current = product?.slug === slug || String(product?.id) === slug ? product : null
  const singleSize = current?.sizes.length === 1 ? current.sizes[0] : null
  const singleColor = current?.colors.length === 1 ? current.colors[0] : null
  const size = state.size ?? singleSize
  const color = state.color ?? singleColor
  const variant = useMemo(() => {
    if (!current) return null
    if (current.variants.length === 1) return current.variants[0]
    return findVariant(current, size, color)
  }, [current, size, color])

  if (error && !current) {
    return error.status === 404 ? (
      <div className="rounded-card border border-border bg-surface p-10 text-center">
        <p className="font-display text-3xl">This gift is not available</p>
        <p className="mt-3 text-small text-muted">It may have been removed from the shop. Explore our other gifts instead.</p>
        <Link to="/products" className="mt-6 inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">Browse all gifts</Link>
      </div>
    ) : (
      <Alert tone="error" action={<Button size="sm" variant="secondary" onClick={reload}>Try again</Button>}>{error.message}</Alert>
    )
  }
  if (!current || loading) return <div className="flex justify-center py-24"><Spinner label="Loading gift" /></div>

  const quote = current.pricingMode === 'QUOTATION_REQUIRED'
  const available = (o, field) => current.variants.some((v) => v[field] === o.value && v.availability !== 'OUT_OF_STOCK' && (o.other == null || v[o.otherField] === o.other))
  const availability = variant ? (quote ? availabilityOf(current) : AVAILABILITY[variant.availability] ?? AVAILABILITY.UNKNOWN) : availabilityOf(current)
  const price = quote ? 'Quote Required' : variant?.price ? formatPrice(variant.price) : priceLabel(current)
  const relatedItems = (related.data?.content ?? []).filter((p) => p.id !== current.id).slice(0, 4)

  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-caption text-muted">
        <Link to="/" className="hover:text-rose">Home</Link> /{' '}
        <Link to={`/products?category=${current.category.slug}`} className="hover:text-rose">{current.category.name}</Link> / {current.name}
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <ProductGallery key={current.id} images={current.images} name={current.name} selectedVariantId={variant?.id} />
          {current.images.length === 0 && <p className="mt-2 text-caption text-muted">Photos for this gift are coming soon.</p>}
        </div>

        <div>
          <p className="text-caption font-semibold uppercase tracking-wide text-rose">{current.category.name}</p>
          <h1 className="mt-2 text-4xl md:text-5xl">{current.name}</h1>
          {current.shortDescription && <p className="mt-4 text-body text-muted">{current.shortDescription}</p>}
          <p className={cn('mt-5 font-display text-2xl text-rose')}>{price}</p>
          <p className={cn('mt-2 text-small', TONE_TEXT[availability.tone])}>
            <span aria-hidden="true">{availability.icon} </span>{availability.label}
          </p>
          {quote && (
            <p className="mt-3 rounded-input bg-cream p-3 text-small text-muted">
              The owner reviews your request and sends a quotation. Nothing is charged until you accept it.
            </p>
          )}

          <OptionPicker
            label="Size"
            options={current.sizes}
            value={size}
            onChange={(v) => set({ size: v })}
            isDisabled={(o) => !available({ value: o, other: color, otherField: 'color' }, 'size')}
            disabledNote={(list) => `${list.join(', ')} ${list.length === 1 ? 'is' : 'are'} not available${color ? ` in ${color}` : ''} right now.`}
          />
          <OptionPicker
            label="Colour"
            options={current.colors}
            value={color}
            onChange={(v) => set({ color: v })}
            isDisabled={(o) => !available({ value: o, other: size, otherField: 'size' }, 'color')}
            disabledNote={(list) => `${list.join(', ')} ${list.length === 1 ? 'is' : 'are'} not available${size ? ` in ${size}` : ''} right now.`}
          />
          {current.variants.length > 1 && !variant && (
            <p className="mt-3 text-caption text-warning">Choose {[current.sizes.length > 0 && !size && 'a size', current.colors.length > 0 && !color && 'a colour'].filter(Boolean).join(' and ')} to see the exact price.</p>
          )}

          <ProductDetailSlot
            name="customization"
            product={current}
            variant={variant}
            quantity={state.quantity}
            onQuantityChange={(q) => set({ quantity: q })}
            fallback={current.customizationFields.length > 0 && (
              <div className="mt-6 rounded-card border border-border bg-surface p-4">
                <p className="text-label">You can personalise this gift</p>
                <ul className="mt-2 flex flex-col gap-1 text-small text-muted">
                  {current.customizationFields.map((f) => (
                    <li key={f.key}>
                      {f.label} · {FIELD_TYPES.find((t) => t.value === f.type)?.label ?? f.type}
                      {f.required ? ' (required)' : ' (optional)'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          />

          <ProductDetailSlot
            name="purchase"
            product={current}
            variant={variant}
            quantity={state.quantity}
            onQuantityChange={(q) => set({ quantity: q })}
            fallback={<PurchaseFallback product={current} quantity={state.quantity} setQuantity={(q) => set({ quantity: q })} />}
          />

          <div className="mt-6 rounded-card bg-rose-pale p-5">
            <p className="font-medium text-rose">A little planning makes it perfect.</p>
            <p className="mt-2 text-small text-ink">{preparationText(current.preparationDays)}. Minimum 3 working days. Unavailable delivery dates are shown at checkout.</p>
            <p className="mt-2 text-small text-muted">Cash on delivery and bank transfer supported. Login or registration is required before checkout, not for browsing.</p>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        <section className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-2xl">Product Details</h2>
          <p className="mt-3 whitespace-pre-line text-small text-muted">{current.description || current.shortDescription || 'Details are confirmed with the shop.'}</p>
        </section>
        <section className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-2xl">Delivery Information</h2>
          <p className="mt-3 text-small text-muted">
            Minimum lead time is 3 working days. Closed days and public holidays set by the shop are shown when you choose a delivery date.
            {current.category.slug === 'customized-cakes' && ' Customized cakes are delivered to nearby areas only.'}
          </p>
        </section>
        <section className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-2xl">Payment Information</h2>
          <p className="mt-3 text-small text-muted">Cash on delivery or bank transfer. Instructions are provided after order validation. No online card payment is offered.</p>
        </section>
      </div>

      {relatedItems.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Related Gifts</h2>
          <ProductGrid className="mt-6">{relatedItems.map((p) => <ProductCard key={p.id} product={p} />)}</ProductGrid>
        </section>
      )}

      <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-card bg-rose-pale p-6 md:flex-row md:items-center">
        <p className="font-display text-2xl">Need help choosing their new favourite?</p>
        <Link to="/contact" className="inline-flex h-11 items-center rounded-input border border-rose bg-surface px-5 text-button text-rose">Contact via WhatsApp</Link>
      </div>
    </div>
  )
}
