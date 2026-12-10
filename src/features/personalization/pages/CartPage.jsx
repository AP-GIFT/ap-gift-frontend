import { useLayoutEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Alert, Button, Spinner, StatusBadge } from '../../../components/ui'
import { useAuth } from '../../../hooks/useAuth.js'
import ProductImage from '../../catalog/components/ProductImage.jsx'
import { emptyCartArt } from '../../../assets/illustrations/index.js'
import EditOptionsDialog from '../components/EditOptionsDialog.jsx'
import OrderSummary from '../components/OrderSummary.jsx'
import QuantityStepper from '../components/QuantityStepper.jsx'
import { useCart } from '../context/cartContext.js'
import { CUSTOM_TYPE_LABEL, money } from '../utils/cartFormat.js'

function Issues({ issues }) {
  if (!issues?.length) return null
  return (
    <ul className="mt-2 flex flex-col gap-1">
      {issues.map((i) => (
        <li key={i.code} className={i.blocking ? 'text-caption text-danger' : 'text-caption text-warning'}>
          {i.blocking ? '! ' : 'ⓘ '}{i.message}
        </li>
      ))}
    </ul>
  )
}

function StandardLine({ line, busy, onQuantity, onEdit, onRemove }) {
  return (
    <article className="rounded-card border border-border bg-surface p-5">
      <div className="flex gap-4">
        <ProductImage image={line.imageUrl ? { url: line.imageUrl } : null} alt={line.productName} className="h-16 w-16 shrink-0 rounded-input" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-body font-semibold">
                {line.productSlug ? <Link to={`/products/${line.productSlug}`} className="hover:text-rose">{line.productName}</Link> : line.productName}
              </h3>
              {line.variantLabel && <p className="text-caption text-rose">{line.variantLabel}</p>}
              <p className="text-caption text-muted">{money(line.unitPrice, 'Price unavailable')} per item</p>
            </div>
            <p className="text-body font-semibold">{money(line.lineTotal, '—')}</p>
          </div>
          <Issues issues={line.issues} />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <QuantityStepper value={line.quantity} max={line.maxQuantity} disabled={busy} onChange={onQuantity} />
      </div>
      <div className="mt-3 flex gap-6">
        {line.productSlug && <button type="button" className="text-small text-rose hover:underline" onClick={onEdit} disabled={busy}>Edit Options</button>}
        <button type="button" className="text-small text-rose hover:underline" onClick={onRemove} disabled={busy}>Remove Item</button>
      </div>
    </article>
  )
}

function CustomRequestCard({ request, busy, onEdit, onRemove }) {
  const box = request.giftBox
  const special = request.specialRequest
  const product = request.product
  return (
    <article className="rounded-card border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-display text-2xl">{request.type === 'GIFT_BOX' ? 'Customized Gift Box' : request.title}</h3>
        <StatusBadge tone={request.type === 'SPECIAL_REQUEST' ? 'accent' : 'info'}>{CUSTOM_TYPE_LABEL[request.type]}</StatusBadge>
      </div>
      {box && (
        <>
          <p className="mt-2 text-small text-muted">
            {[...box.items.map((i) => `${i.productName} × ${i.quantity}`), ...box.specialItems.map((s) => `${s.itemName} × ${s.quantity}`)].join(' · ')}
          </p>
          {box.personalization.giftMessage && <p className="mt-3 text-small">“{box.personalization.giftMessage}”</p>}
          <div className="mt-3 flex justify-between text-small"><span className="text-muted">Packaging</span><span>{[box.personalization.boxStyle, box.personalization.boxColour].filter(Boolean).join(' · ') || 'Owner to choose'}</span></div>
        </>
      )}
      {product && (
        <>
          <p className="mt-2 text-small text-muted">{[product.variantLabel, `Quantity ${product.quantity}`].filter(Boolean).join(' · ')}</p>
          {product.customization.length > 0 && (
            <ul className="mt-2 text-small text-ink">
              {product.customization.map((c) => <li key={c.key}><span className="text-muted">{c.label}:</span> {c.file ? c.file.fileName : c.value}</li>)}
            </ul>
          )}
        </>
      )}
      {special && (
        <p className="mt-2 text-small text-muted">{special.description} Availability and price are not confirmed.</p>
      )}
      <div className="mt-3 flex justify-between text-small">
        <span className="text-muted">Known item subtotal</span>
        <span>{money(request.knownSubtotal, 'Quotation required')}</span>
      </div>
      {request.pendingCharges.length > 0 && <p className="mt-2 text-caption text-muted">{request.pendingCharges.join(', ')} and delivery will be quoted.</p>}
      <Issues issues={request.issues} />
      <div className="mt-4 flex flex-wrap gap-4">
        <Button variant="secondary" size="sm" onClick={onEdit} disabled={busy}>
          {request.type === 'GIFT_BOX' ? 'Edit Gift Box' : request.type === 'SPECIAL_REQUEST' ? 'Edit Request' : 'Edit Customization'}
        </Button>
        <button type="button" className="text-small text-rose hover:underline" onClick={onRemove} disabled={busy}>Remove</button>
      </div>
    </article>
  )
}

/** C06 Shopping Cart: standard and custom groups, known totals and quotation-required charges. */
export default function CartPage() {
  const location = useLocation()
  const { cart, error, notices, dismissNotices, updateItem, removeItem, disabled, refresh } = useCart()
  const { status } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(null)
  const [message, setMessage] = useState(null)
  const [editing, setEditing] = useState(null)

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [location.key])

  if (disabled) return <Alert tone="info">The owner account has no shopping cart. Sign in as a customer to shop.</Alert>
  if (!cart && error) return <Alert tone="error" action={<Button size="sm" variant="secondary" onClick={refresh}>Try again</Button>}>{error.message}</Alert>
  if (!cart) return <div className="flex justify-center py-24"><Spinner label="Loading your cart" /></div>

  const act = async (call, done) => {
    setBusy(true)
    setFailure(null)
    setMessage(null)
    try {
      await call()
      if (done) setMessage(done)
    } catch (e) {
      setFailure(e)
    } finally {
      setBusy(false)
    }
  }

  const header = (
    <>
      <nav aria-label="Breadcrumb" className="text-caption text-muted"><Link to="/" className="hover:text-rose">Home</Link> / Shopping Cart</nav>
      <p className="mt-6 text-caption font-semibold uppercase tracking-wide text-rose">Shopping cart</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Your lovely finds.</h1>
      <p className="mt-3 text-body text-muted">Review the gifts and requests you have added.</p>
    </>
  )

  if (cart.itemCount === 0) {
    return (
      <div>
        {header}
        <div className="mt-8 rounded-card border border-border bg-surface p-10 text-center">
          <img src={emptyCartArt} alt="" className="mx-auto mb-6 w-64 max-w-full rounded-card" />
          <p className="font-display text-3xl">Your cart is waiting for its first gift.</p>
          <p className="mt-3 text-small text-muted">Browse our gifts, build a gift box or ask us to source something special.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/products" className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">Browse all gifts</Link>
            <Link to="/gift-box" className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Build a Gift Box</Link>
          </div>
        </div>
      </div>
    )
  }

  const editCustom = (request) => {
    if (request.type === 'GIFT_BOX') navigate(`/gift-box?box=${request.itemId}`)
    else if (request.type === 'SPECIAL_REQUEST') navigate(`/gift-box/special-request?item=${request.itemId}`)
    else setEditing(request.product)
  }

  return (
    <div>
      {header}
      {notices.length > 0 && (
        <Alert tone="success" className="mt-6" action={<Button size="sm" variant="ghost" onClick={dismissNotices}>Dismiss</Button>}>
          {notices.map((n) => n.message).join(' ')}
        </Alert>
      )}
      {cart.standardItems.length > 0 && cart.customRequests.length > 0 && (
        <div className="mt-6 rounded-card bg-rose-pale p-5">
          <p className="font-display text-xl">Two ways to order</p>
          <p className="mt-1 text-small text-ink">Your ready-to-order gifts and customized gifts will be processed separately so we can confirm your personalized requirements. Each group will receive its own reference.</p>
        </div>
      )}
      {failure && <Alert tone="error" className="mt-4">{failure.message}</Alert>}
      {message && <p role="status" className="mt-4 text-small text-success">✓ {message}</p>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-8">
          {cart.standardItems.length > 0 && (
            <section>
              <h2 className="text-3xl">Ready-to-order gifts</h2>
              <div className="mt-4 flex flex-col gap-4">
                {cart.standardItems.map((line) => (
                  <StandardLine key={line.itemId} line={line} busy={busy}
                    onQuantity={(q) => act(() => updateItem(line.itemId, { quantity: q }), 'Quantity updated. Known item costs are recalculated.')}
                    onEdit={() => setEditing(line)}
                    onRemove={() => act(() => removeItem(line.itemId), 'Item removed. Your known subtotal has been updated.')} />
                ))}
              </div>
            </section>
          )}
          {cart.customRequests.length > 0 && (
            <section>
              <h2 className="text-3xl">Custom requests</h2>
              <div className="mt-4 flex flex-col gap-4">
                {cart.customRequests.map((request) => (
                  <CustomRequestCard key={request.itemId} request={request} busy={busy}
                    onEdit={() => editCustom(request)}
                    onRemove={() => act(() => removeItem(request.itemId), 'Request removed.')} />
                ))}
              </div>
            </section>
          )}
        </div>
        <OrderSummary summary={cart.summary} authenticated={status === 'authenticated'} />
      </div>

      {editing && (
        <EditOptionsDialog line={editing} onClose={() => setEditing(null)}
          onSave={(body) => updateItem(editing.itemId, body).then(() => setMessage('Your changes were saved.'))} />
      )}
    </div>
  )
}
