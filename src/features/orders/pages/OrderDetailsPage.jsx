import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { Alert, Button, Card, Spinner } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import {
  BankTransferInstructions,
  fetchBankTransferInstructions,
  fetchPaymentProofs,
  PaymentStatusPanel,
  ProofReceivedNotice,
  ReceiptHistory,
  ReceiptUploadForm,
  StripePaymentCard,
  submitPaymentProof,
} from '../../finance'
import { fetchMyOrder } from '../api/orderApi.js'
import OrderItemsList from '../components/OrderItemsList.jsx'
import OrderProgress from '../components/OrderProgress.jsx'
import OrderStatusBadge from '../components/OrderStatusBadge.jsx'
import OrderTimeline from '../components/OrderTimeline.jsx'
import { addressText, DESIGN_STATUS_LABEL, deliveryDateText, ORDER_TYPE_LABEL, PAYMENT_METHOD_LABEL } from '../utils/orderFormat.js'

/** C08 bank transfer flow for the customer's own confirmed order (Module 7 components, Module 4 routes). */
function BankTransferSection({ order, onChanged }) {
  const [instructions, setInstructions] = useState(null)
  const [proofs, setProofs] = useState([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const reference = order.reference
  useEffect(() => {
    fetchBankTransferInstructions(reference).then(setInstructions, setError)
    fetchPaymentProofs(reference).then(setProofs, () => setProofs([]))
  }, [reference])
  const latest = proofs[0]
  const open = !['PAID', 'CANCELLED'].includes(order.payment?.status)
  return (
    <Card>
      <h2 className="text-2xl">Bank transfer</h2>
      {error && <Alert tone="info" className="mt-3">{error.message}</Alert>}
      {instructions && !uploading && <div className="mt-3"><BankTransferInstructions instructions={instructions} onUploadReceipt={open ? () => setUploading(true) : undefined} /></div>}
      {uploading && (
        <div className="mt-3">
          <ReceiptUploadForm orderReference={reference} amountDue={order.payment?.outstanding ?? order.total}
            onSubmit={(p) => submitPaymentProof(reference, p)}
            onSubmitted={(proof) => { setProofs([proof, ...proofs]); setUploading(false); onChanged() }} />
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => setUploading(false)}>Cancel</Button>
        </div>
      )}
      {latest && !uploading && <div className="mt-4"><ProofReceivedNotice orderReference={reference} proof={latest} /></div>}
      {proofs.length > 0 && !uploading && (
        <div className="mt-4">
          <h3 className="text-label font-semibold">Your receipts and verification status</h3>
          <ReceiptHistory proofs={proofs} showFiles={false} />
        </div>
      )}
    </Card>
  )
}

/** C17 Customer Order Details (standard orders and custom requests). */
export default function OrderDetailsPage({ standalone = false }) {
  const { reference } = useParams()
  const [search] = useSearchParams()
  const ordersPath = standalone ? PATHS.MY_ORDERS : PATHS.ACCOUNT_ORDERS
  const { data: order, error, loading, reload } = useRemote(() => fetchMyOrder(reference), reference, { pollInterval: 20000 })
  if (error) return <Alert tone="error">{error.status === 404 ? 'We could not find this order in your account.' : error.message}</Alert>
  if (!order || loading && order.reference !== reference) return <Spinner label="Loading order" />
  const confirmed = order.confirmedAt != null && !['CANCELLED', 'DECLINED'].includes(order.status)
  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-caption font-semibold uppercase tracking-wide text-rose">
          <Link to={ordersPath} className="hover:underline">{standalone ? 'My Orders' : 'My account'}</Link> / Order details
        </p>
        <h2 className="mt-1 font-display text-4xl">{order.reference}</h2>
        <p className="text-small text-muted">{ORDER_TYPE_LABEL[order.orderType]} · placed {formatDate(order.placedAt)}</p>
        {order.orderType === 'CUSTOM' && (
          <Link to={`/account/requests/${encodeURIComponent(order.reference)}`} className="mt-3 inline-flex h-10 items-center rounded-input border border-rose px-4 text-button text-rose">
            {order.status === 'AWAITING_CUSTOMER_ACCEPTANCE' ? 'Review Quotation' : 'View Quotations'}
          </Link>
        )}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h3 className="text-2xl">Ordered items</h3>
            <OrderItemsList items={order.items} />
            <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3 text-small">
              {order.itemsSubtotal != null && <><dt className="text-muted">Items</dt><dd className="text-right">{formatMoney(order.itemsSubtotal)}</dd></>}
              {order.deliveryCharge != null && order.total != null && <><dt className="text-muted">Delivery</dt><dd className="text-right">{formatMoney(order.deliveryCharge)}</dd></>}
              <dt className="font-semibold">Total</dt>
              <dd className="text-right font-semibold">{order.total != null ? formatMoney(order.total) : `Quotation required${order.knownItemsSubtotal ? ` (known items ${formatMoney(order.knownItemsSubtotal)})` : ''}`}</dd>
            </dl>
          </Card>
          <Card>
            <h3 className="text-2xl">Order progress</h3>
            <div className="mt-2 flex items-center justify-between text-small"><span className="text-muted">Current stage</span><OrderStatusBadge status={order.status} /></div>
            <div className="mt-3"><OrderProgress stages={order.progress} /></div>
            {order.closedReason && <p className="mt-3 text-small text-muted">Reason: {order.closedReason}</p>}
            <div className="mt-4"><OrderTimeline entries={order.timeline} /></div>
          </Card>
          {order.designs.length > 0 && (
            <Card>
              <h3 className="text-2xl">Design approval</h3>
              <ul className="mt-2 flex flex-col gap-2 text-small">
                {order.designs.map((d) => (
                  <li key={d.itemReference} className="flex flex-wrap items-center justify-between gap-2">
                    <span>{d.itemTitle} · {DESIGN_STATUS_LABEL[d.status] ?? d.status}</span>
                    <Link to={`/account/designs/${d.designId}`} className="text-rose">{d.status === 'AWAITING_CUSTOMER' ? 'Approve Design' : 'View Design'}</Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <aside className="flex flex-col gap-4">
          <PaymentStatusPanel payment={order.payment} title="Payment details" />
          <Card>
            <p className="text-small text-muted">Payment method: {PAYMENT_METHOD_LABEL[order.paymentMethod]}{order.orderType === 'CUSTOM' && !order.confirmedAt ? ' (preference)' : ''}</p>
          </Card>
          {confirmed && order.paymentMethod === 'BANK_TRANSFER' && <BankTransferSection order={order} onChanged={reload} />}
          {confirmed && order.paymentMethod === 'STRIPE' && <StripePaymentCard key={order.reference}
            reference={order.reference} payment={order.payment} returnState={search.get('payment')} onChanged={reload} />}
          <Card>
            <h3 className="text-2xl">Delivery information</h3>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-small">
              <dt className="text-muted">Date</dt><dd className="text-right">{deliveryDateText(order.delivery.date, order.delivery.dateKind)}</dd>
              {order.delivery.areaName && <><dt className="text-muted">Area</dt><dd className="text-right">{order.delivery.areaName}</dd></>}
            </dl>
            <p className="mt-2 text-small">{addressText(order.delivery)}</p>
            <p className="text-small text-muted">Recipient: {order.recipient.name} · {order.recipient.phone}</p>
            {order.recipient.giftMessage && <p className="text-small text-muted">Gift message: “{order.recipient.giftMessage}”</p>}
          </Card>
          <Link to={`/tracking/${encodeURIComponent(order.reference)}`} className="inline-flex h-11 items-center justify-center rounded-input border border-rose px-5 text-button text-rose">Track Delivery</Link>
          <Link to="/contact" className="inline-flex h-11 items-center justify-center rounded-input border border-rose px-5 text-button text-rose">Contact Owner</Link>
        </aside>
      </div>
    </div>
  )
}
