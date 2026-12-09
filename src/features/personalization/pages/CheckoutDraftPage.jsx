import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Alert, Spinner } from '../../../components/ui'
import { DeliveryDatePicker } from '../../delivery'
import { getCheckoutDraft } from '../api/cartApi.js'
import { money } from '../utils/cartFormat.js'

/**
 * /checkout entry (customers only). Shows the checkout draft Module 3 hands to Module 4. Order
 * submission, delivery and payment steps belong to Module 4 and are not part of this module.
 */
export default function CheckoutDraftPage() {
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState(null)
  const [delivery, setDelivery] = useState({})
  useEffect(() => {
    getCheckoutDraft().then(setDraft, setError)
  }, [])
  if (error) return <Alert tone="error">{error.message}</Alert>
  if (!draft) return <div className="flex justify-center py-24"><Spinner label="Preparing checkout" /></div>
  return (
    <div>
      <h1 className="text-4xl">Checkout</h1>
      <Alert tone="info" className="mt-6" title="Order submission opens with the orders module">
        Your cart is ready and kept in your account. Delivery, payment and order confirmation are added by Module 4 (Checkout and Order Management).
      </Alert>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-card bg-surface p-5">
          <h2 className="font-display text-2xl">Standard order</h2>
          <ul className="mt-3 flex flex-col gap-2 text-small">
            {draft.standardItems.map((l) => <li key={l.itemId} className="flex justify-between"><span>{l.productName} × {l.quantity}</span><span>{money(l.lineTotal)}</span></li>)}
            {draft.standardItems.length === 0 && <li className="text-muted">No ready-to-order gifts.</li>}
          </ul>
          <p className="mt-3 flex justify-between text-small font-semibold"><span>Known standard total</span><span>{money(draft.summary.knownStandardTotal)}</span></p>
        </section>
        <section className="rounded-card bg-surface p-5">
          <h2 className="font-display text-2xl">Custom request</h2>
          <ul className="mt-3 flex flex-col gap-2 text-small">
            {draft.customRequests.map((c) => <li key={c.itemId} className="flex justify-between"><span>{c.title}</span><span>{money(c.knownSubtotal, 'Quotation required')}</span></li>)}
            {draft.customRequests.length === 0 && <li className="text-muted">No custom requests.</li>}
          </ul>
          {draft.summary.quotationRequired && <p className="mt-3 text-caption text-muted">Pending: {draft.summary.pendingCharges.join(', ')}. The owner sends a quotation.</p>}
        </section>
      </div>
      {draft.standardItems.length > 0 && (
        <section className="mt-6 rounded-card bg-surface p-5">
          <h2 className="font-display text-2xl">Delivery</h2>
          <p className="mt-1 text-small text-muted">Check the delivery area and earliest date for your ready-to-order gifts. Your choice is saved when order submission opens.</p>
          <div className="mt-4 max-w-xl">
            <DeliveryDatePicker variantIds={draft.standardItems.map((l) => l.variantId)} value={delivery} onChange={setDelivery} />
          </div>
        </section>
      )}
      {draft.blockingIssues.length > 0 && <Alert tone="error" className="mt-6">Some items need attention in your cart before checkout.</Alert>}
      <Link to="/cart" className="mt-6 inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Back to Cart</Link>
    </div>
  )
}
