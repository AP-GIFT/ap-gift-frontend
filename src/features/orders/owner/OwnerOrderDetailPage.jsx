import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Button, Card, Dialog, SelectField, Spinner, TextArea } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { OrderCostingPanel, OrderPaymentPanel, PaymentStatusBadge } from '../../finance'
import { getOwnerDesign } from '../../personalization/api/cartApi.js'
import OwnerDesignPanel from '../../personalization/owner/OwnerDesignPanel.jsx'
import { addOrderNote, cancelOrder, changeOrderStatus, fetchOwnerOrder } from '../api/orderApi.js'
import OrderItemsList from '../components/OrderItemsList.jsx'
import OrderStatusBadge from '../components/OrderStatusBadge.jsx'
import OrderTimeline from '../components/OrderTimeline.jsx'
import { addressText, DESIGN_STATUS_LABEL, ORDER_TYPE_LABEL, orderStatusOf, PAYMENT_METHOD_LABEL } from '../utils/orderFormat.js'

function Row({ label, children }) {
  return <><dt className="text-muted">{label}</dt><dd className="text-right text-ink">{children}</dd></>
}

/** Embeds Module 3's owner design panel for one design-approval item. */
function DesignSection({ link }) {
  const [design, setDesign] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { getOwnerDesign(link.designId).then(setDesign, setError) }, [link.designId])
  return (
    <div className="mt-3">
      <p className="text-small font-semibold">{link.itemTitle} · {DESIGN_STATUS_LABEL[link.status] ?? link.status}</p>
      {error && <Alert tone="error">{error.message}</Alert>}
      {design && <OwnerDesignPanel design={design} onChange={setDesign} />}
    </div>
  )
}

/** A04 Order Details (43:36808): owner view with lifecycle actions, timeline, notes and module panels. */
export default function OwnerOrderDetailPage() {
  const { reference } = useParams()
  const remote = useRemote(() => fetchOwnerOrder(reference), reference)
  const [view, setView] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [costingVersion, setCostingVersion] = useState(0)
  const [target, setTarget] = useState('')
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(null)
  const data = view?.order.reference === reference ? view : remote.data

  if (remote.error) return <Alert tone="error">{remote.error.status === 404 ? 'Order not found.' : remote.error.message}</Alert>
  if (!data) return <Spinner label="Loading order" />
  const { order, owner } = data

  async function run(action) {
    setBusy(true)
    setActionError(null)
    try {
      const next = await action()
      if (next?.order) setView(next)
      else remote.reload()
      setDialog(null)
      setText('')
    } catch (error) {
      setActionError(error)
    } finally {
      setBusy(false)
    }
  }

  async function saveNote() {
    if (!note.trim()) return
    setBusy(true)
    try {
      await addOrderNote(order.reference, note.trim())
      setNote('')
      setView(null)
      remote.reload()
    } catch (error) {
      setActionError(error)
    } finally {
      setBusy(false)
    }
  }

  const reserved = owner.reservations.reduce((n, r) => n + (r.tracked ? r.quantity : 0), 0)
  return (
    <div>
      <Link to="/owner/orders" className="text-small text-rose">← Orders</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">{order.reference}</h1>
          <p className="text-small text-muted">{ORDER_TYPE_LABEL[order.orderType]} · Placed {formatDate(order.placedAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OrderStatusBadge status={order.status} />
          {owner.allowedTransitions.length > 0 && (
            <Button onClick={() => { setTarget(owner.allowedTransitions[0]); setDialog('status') }}>Update Order Status</Button>
          )}
        </div>
      </div>
      {actionError && <Alert tone="error" className="mt-4">{actionError.message}</Alert>}
      {order.orderType === 'CUSTOM' && ['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_CUSTOMER_ACCEPTANCE'].includes(order.status) && (
        <Alert tone="info" className="mt-4" title="Quotation required">
          {order.status === 'AWAITING_CUSTOMER_ACCEPTANCE'
            ? 'The quotation has been sent. The order and its sales total are confirmed after the customer accepts it; profit will be available then. No stock is reserved and no payment is due yet.'
            : 'This request is confirmed only after the customer accepts a quotation (review it under Quotation). No stock is reserved and no payment is due until then.'}
        </Alert>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-2xl">Order items</h2>
            <OrderItemsList items={order.items} />
            <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3 text-small">
              {order.itemsSubtotal != null && <Row label="Items">{formatMoney(order.itemsSubtotal)}</Row>}
              {order.knownItemsSubtotal != null && order.orderType === 'CUSTOM' && <Row label="Known items">{formatMoney(order.knownItemsSubtotal)}</Row>}
              {order.deliveryCharge != null && <Row label="Delivery charge">{formatMoney(order.deliveryCharge)}</Row>}
              <dt className="font-semibold">Order total</dt><dd className="text-right font-semibold">{order.total != null ? formatMoney(order.total) : 'Quote Pending'}</dd>
            </dl>
            {order.recipient.giftMessage && <p className="mt-2 text-small text-muted">Gift message · “{order.recipient.giftMessage}”</p>}
          </Card>
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <h2 className="text-2xl">Customer</h2>
              <p className="mt-2 font-semibold">{order.customer.name}</p>
              <p className="text-small">{order.customer.email}</p>
              <p className="text-small">{order.customer.phone}</p>
              <a href={`tel:${order.customer.phone.replace(/\s/g, '')}`} className="mt-3 inline-flex h-10 items-center rounded-input border border-rose px-4 text-button text-rose">Contact Customer</a>
            </Card>
            <Card>
              <h2 className="text-2xl">Gift recipient</h2>
              <p className="mt-2 font-semibold">{order.recipient.sameAsCustomer ? `${order.recipient.name} (customer)` : order.recipient.name}</p>
              <p className="text-small">{order.recipient.phone}</p>
            </Card>
          </div>
          <Card>
            <h2 className="text-2xl">Delivery and courier</h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-small">
              <Row label="Requested delivery">{order.delivery.requestedDate}</Row>
              <Row label="Confirmed delivery">{order.delivery.confirmedDate ?? 'Not confirmed yet'}</Row>
              <Row label="Delivery area">{order.delivery.areaName ?? '-'}</Row>
              <Row label="Courier assignment">{owner.courier ? owner.courier.name : 'Not yet assigned (Module 8 Part B)'}</Row>
            </dl>
            <p className="mt-2 text-small">{addressText(order.delivery)}</p>
            {order.delivery.instructions && <p className="text-caption text-muted">Delivery note: {order.delivery.instructions}</p>}
          </Card>
          <Card>
            <h2 className="text-2xl">Order activity timeline</h2>
            <p className="mt-1 text-small font-semibold text-rose">{orderStatusOf(order.status).label}</p>
            <OrderTimeline entries={order.timeline} />
          </Card>
          {order.designs.length > 0 && (
            <Card>
              <h2 className="text-2xl">Design approval</h2>
              <p className="text-small text-muted">The order cannot be marked ready for dispatch until the customer approves each design.</p>
              {order.designs.map((d) => <DesignSection key={d.itemReference} link={d} />)}
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="text-2xl">Payment and fulfillment</h2>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-small">
              <Row label="Payment method">{PAYMENT_METHOD_LABEL[order.paymentMethod]}</Row>
              <Row label="Payment status"><PaymentStatusBadge status={order.payment?.status} /></Row>
              {order.payment?.amountDue != null && <Row label="Outstanding">{formatMoney(order.payment.outstanding)}</Row>}
              <Row label="Design approval">{order.designApprovalRequired ? (order.designs.every((d) => d.status === 'APPROVED') ? 'Approved' : 'Pending') : 'Not applicable'}</Row>
              <Row label="Reserved inventory">{owner.stockIssued ? 'Issued' : owner.stockReserved ? `${reserved} unit(s) reserved` : 'None'}</Row>
            </dl>
            <p className="mt-3 text-caption text-muted">Payment, design approval and delivery are tracked independently of order status.</p>
          </Card>
          <Card>
            <h2 className="text-2xl">Quotation</h2>
            <p className="mt-2 text-small text-muted">
              {order.quotationReference ? `Accepted quotation ${order.quotationReference}.`
                : order.status === 'AWAITING_CUSTOMER_ACCEPTANCE' ? 'Quotation sent; waiting for the customer to accept it.'
                  : order.orderType === 'CUSTOM' ? 'Review the request, prepare and send the quotation.' : 'Not applicable for standard orders.'}
            </p>
            {order.orderType === 'CUSTOM' && (
              <Link to="quotation" relative="path" className="mt-3 inline-flex h-10 items-center rounded-input border border-rose px-4 text-button text-rose">
                {order.quotationReference || order.status === 'AWAITING_CUSTOMER_ACCEPTANCE' ? 'View Quotation' : 'Review and Quote'}
              </Link>
            )}
          </Card>
          {order.confirmedAt && <OrderPaymentPanel orderReference={order.reference} onChanged={() => { remote.reload(); setCostingVersion((v) => v + 1) }} />}
          <OrderCostingPanel orderReference={order.reference} refreshKey={costingVersion} />
          <Card>
            <h2 className="text-2xl">Internal notes</h2>
            <p className="text-caption text-muted">Owner only. Keep packing notes separate from the customer’s gift message.</p>
            <ul className="mt-2 flex flex-col gap-2 text-small">
              {owner.notes.map((n) => <li key={n.id}><span className="text-caption text-muted">{formatDate(n.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</span><br />{n.note}</li>)}
            </ul>
            <TextArea label="Add a note" rows={2} maxLength={2000} className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} />
            <Button size="sm" variant="secondary" className="mt-2" disabled={!note.trim()} loading={busy && !dialog} onClick={saveNote}>Save Note</Button>
            {owner.canCancel && <Button size="sm" variant="ghost" className="mt-3 text-danger" onClick={() => setDialog('cancel')}>Cancel Order</Button>}
          </Card>
        </aside>
      </div>

      <Dialog open={dialog === 'status'} onClose={() => setDialog(null)} title="Update order status">
        <SelectField label="New status" value={target} onChange={(e) => setTarget(e.target.value)}
          options={owner.allowedTransitions.map((s) => ({ value: s, label: orderStatusOf(s).label }))} />
        <TextArea label={target === 'DECLINED' ? 'Reason (shown to the customer)' : 'Note for the customer (optional)'} rows={3} className="mt-3" value={text} onChange={(e) => setText(e.target.value)} />
        {actionError && <Alert tone="error" className="mt-3">{actionError.message}</Alert>}
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDialog(null)}>Close</Button>
          <Button loading={busy} onClick={() => run(() => changeOrderStatus(order.reference, { status: target, note: text || null, version: owner.version }))}>Save</Button>
        </div>
      </Dialog>
      <Dialog open={dialog === 'cancel'} onClose={() => setDialog(null)} title="Cancel this order?">
        <p className="text-small text-muted">Reserved stock is released and the payment obligation is cancelled. If money was already recorded, cancellation is refused until a refund is recorded.</p>
        <TextArea label="Reason" required rows={3} className="mt-3" value={text} onChange={(e) => setText(e.target.value)} />
        {actionError && <Alert tone="error" className="mt-3">{actionError.message}</Alert>}
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDialog(null)}>Keep Order</Button>
          <Button variant="danger" loading={busy} disabled={text.trim().length < 3} onClick={() => run(() => cancelOrder(order.reference, { reason: text.trim(), version: owner.version }))}>Cancel Order</Button>
        </div>
      </Dialog>
    </div>
  )
}
