import { Link, useLocation } from 'react-router'
import { Alert, Card } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { PaymentStatusBadge, StripePaymentCard } from '../../finance'
import { addressText, deliveryDateText, PAYMENT_METHOD_LABEL } from '../utils/orderFormat.js'

function itemLine(order) {
  return order.items.map((i) => `${i.title}${i.variantLabel ? ` · ${i.variantLabel}` : ''} × ${i.quantity}`).join(' / ')
}

function StandardCard({ order }) {
  return (
    <Card>
      <h2 className="text-2xl">✓ Standard Order · Confirmed</h2>
      <p className="mt-2 font-display text-3xl text-rose">{order.reference}</p>
      <p className="mt-2 text-small">{itemLine(order)}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-small">
        <dt className="font-semibold">Confirmed total</dt><dd className="text-right text-lg font-semibold">{formatMoney(order.total)}</dd>
        <dt className="text-muted">Payment method</dt><dd className="text-right">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</dd>
        <dt className="text-muted">Payment status</dt><dd className="text-right"><PaymentStatusBadge status={order.payment?.status} /></dd>
        <dt className="text-muted">Scheduled delivery</dt><dd className="text-right">{deliveryDateText(order.delivery.date, order.delivery.dateKind)}</dd>
      </dl>
      <p className="mt-2 text-small text-muted">{addressText(order.delivery)}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link to={`/account/orders/${encodeURIComponent(order.reference)}`} className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">
          {order.paymentMethod === 'BANK_TRANSFER' ? 'View Bank Transfer Details' : 'View Order'}
        </Link>
      </div>
    </Card>
  )
}

function CustomCard({ order }) {
  return (
    <Card>
      <h2 className="text-2xl">Custom Request · Awaiting Owner Review</h2>
      <p className="mt-2 font-display text-3xl text-rose">{order.reference}</p>
      <p className="mt-2 text-small">{itemLine(order)}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-small">
        <dt className="text-muted">Known item subtotal</dt><dd className="text-right">{order.knownItemsSubtotal != null ? formatMoney(order.knownItemsSubtotal) : '-'}</dd>
        <dt className="text-muted">Final total</dt><dd className="text-right">Quotation required</dd>
        <dt className="text-muted">Requested date</dt><dd className="text-right">{deliveryDateText(order.delivery.date, order.delivery.dateKind)}</dd>
        <dt className="text-muted">Payment</dt><dd className="text-right">Not due until you accept the quotation</dd>
      </dl>
      {order.designApprovalRequired && <p className="mt-3 text-small text-muted">You will be asked to approve the design proof before it is printed.</p>}
      <Link to={`/account/orders/${encodeURIComponent(order.reference)}`} className="mt-4 inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Track Request</Link>
    </Card>
  )
}

/** C10 Order Confirmation: standard, custom and mixed results of one checkout. */
export default function OrderConfirmationPage() {
  const { state } = useLocation()
  const result = state?.result
  if (!result) {
    return (
      <div className="py-12">
        <Alert tone="info">Your recent orders are in My Orders.</Alert>
        <Link to="/account/orders" className="mt-6 inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">View My Orders</Link>
      </div>
    )
  }
  const { standardOrder: std, customRequest: custom } = result
  const stripeOrder = std?.paymentMethod === 'STRIPE'
  const title = std && custom ? 'Two references, one checkout.' : stripeOrder ? 'Your order is ready for payment.'
    : std ? 'Thank you, your order is confirmed.' : 'We received your request.'
  const intro = std && custom
    ? 'Your standard order is confirmed. Your personalized request is awaiting owner review.'
    : stripeOrder ? 'Your order is saved. Continue to Stripe to complete your test payment.'
      : std ? 'Confirmation does not mean payment has been received.' : 'AP Gift will review it and send you a quotation to accept.'
  return (
    <div>
      <p className="text-caption font-semibold uppercase tracking-wide text-rose">Checkout / Confirmation</p>
      <h1 className="mt-2 text-4xl md:text-5xl">{title}</h1>
      <p className="mt-2 text-small text-muted">{intro}</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          {std && <StandardCard order={std} />}
          {custom && <CustomCard order={custom} />}
        </div>
        <aside className="flex flex-col gap-4">
          {stripeOrder && <StripePaymentCard reference={std.reference} payment={std.payment} />}
          <div className="rounded-card bg-cream p-5">
            <h2 className="text-2xl">What happens next?</h2>
            <p className="mt-2 text-small text-muted">
              {stripeOrder ? 'You can return to this order from My Orders if you need to finish paying later. '
                : std ? 'We’ll prepare the ready-to-order gifts. ' : ''}
              {custom ? 'Your custom request moves forward only after you accept the final quotation.' : ''}
              {std?.paymentMethod === 'BANK_TRANSFER' ? ' Transfer the amount and upload your receipt from the order page.' : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/account/orders" className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">View My Orders</Link>
            <Link to="/products" className="inline-flex h-11 items-center rounded-input px-5 text-button text-rose">Continue Shopping</Link>
          </div>
        </aside>
      </div>
    </div>
  )
}
