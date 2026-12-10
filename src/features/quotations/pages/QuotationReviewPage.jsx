import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Button, Card, Dialog, Spinner, TextArea } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { fetchMyOrder, OrderItemsList, OrderStatusBadge, PAYMENT_METHOD_LABEL } from '../../orders'
import { decideQuotation, fetchMyQuotations } from '../api/quotationApi.js'
import QuotationBreakdown from '../components/QuotationBreakdown.jsx'
import QuotationHistory from '../components/QuotationHistory.jsx'
import QuotationStatusBadge from '../components/QuotationStatusBadge.jsx'

const DIALOG = {
  ACCEPTED: { title: 'Accept this quotation?', button: 'Accept Quotation', label: null,
    text: 'Accepting confirms your order at this price and delivery date. Payment becomes due after confirmation.' },
  CHANGES_REQUESTED: { title: 'Request changes', button: 'Send Request', label: 'What would you like changed?',
    text: 'AP Gift will review your request and send a revised quotation.' },
  DECLINED: { title: 'Decline this quotation?', button: 'Decline Quotation', label: 'Reason (optional)',
    text: 'Declining closes this request. You can place a new request at any time.' },
}

/** Explains the request state when there is no quotation to decide on. */
function StateNotice({ data, latest }) {
  const status = data.orderStatus
  if (status === 'DECLINED') return <Alert tone="info" title="Request closed">This request was declined{latest?.decision?.decision === 'DECLINED' ? ' by you' : ''}. No payment is due.</Alert>
  if (status === 'CANCELLED') return <Alert tone="info" title="Request cancelled">This request was cancelled. No payment is due.</Alert>
  if (latest?.displayStatus === 'ACCEPTED') return <Alert tone="success" title="Quotation accepted">Your order is confirmed. You can follow it and pay from the order details.</Alert>
  if (latest?.displayStatus === 'CHANGES_REQUESTED') return <Alert tone="info" title="Changes requested">AP Gift is preparing a revised quotation.</Alert>
  if (latest?.displayStatus === 'EXPIRED') return <Alert tone="warning" title="Quotation expired">This quotation is no longer valid. Contact AP Gift to receive an updated quotation.</Alert>
  return <Alert tone="info" title="Waiting for review">AP Gift is reviewing your request. You will see the quotation here once it is sent.</Alert>
}

/** C18 Customer Quotation Review. Only the current, valid version can be accepted. */
export default function QuotationReviewPage() {
  const { reference } = useParams()
  const quotes = useRemote(() => fetchMyQuotations(reference), reference, { pollInterval: 20000 })
  const order = useRemote(() => fetchMyOrder(reference), reference, { pollInterval: 20000 })
  const [decision, setDecision] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)
  const [selectedId, setSelectedId] = useState(null)

  if (quotes.error) return <Alert tone="error">{quotes.error.status === 404 ? 'We could not find this request in your account.' : quotes.error.message}</Alert>
  if (!quotes.data) return <Spinner label="Loading quotation" />
  const data = quotes.data
  const current = data.current
  const latest = data.versions[0]
  const shown = data.versions.find((v) => v.id === selectedId) ?? current ?? latest
  const confirmedCardOrder = data.paymentMethod === 'STRIPE' && (done === 'ACCEPTED' ||
    Boolean(order.data?.confirmedAt) && data.orderStatus !== 'CANCELLED')

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await decideQuotation(current.id, { decision, versionNumber: current.versionNumber, message: message.trim() || undefined })
      setDone(decision)
      setDecision(null)
      setMessage('')
      setSelectedId(null)
      quotes.reload()
      order.reload()
    } catch (e) {
      setError(e)
      if (e.status === 409) quotes.reload()
    } finally {
      setBusy(false)
    }
  }
  const needsMessage = decision === 'CHANGES_REQUESTED'

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-caption font-semibold uppercase tracking-wide text-rose">My account / Custom requests</p>
        <h2 className="mt-1 font-display text-4xl">
          {current ? (current.versionNumber > 1 ? 'Revised quotation received.' : 'Quotation received.') : 'Your custom request'}
        </h2>
        <p className="text-small text-muted">Request {data.orderReference} · <OrderStatusBadge status={data.orderStatus} /></p>
      </div>
      {done === 'ACCEPTED' && <Alert tone="success" title="Thank you, your order is confirmed">Stock has been reserved and payment is now due as shown in your order details.</Alert>}
      {done === 'CHANGES_REQUESTED' && <Alert tone="success" title="Request sent">We will send you a revised quotation.</Alert>}
      {done === 'DECLINED' && <Alert tone="info" title="Quotation declined">This request is now closed.</Alert>}
      {error && <Alert tone="error">{error.message}</Alert>}
      {!current && !done && <StateNotice data={data} latest={latest} />}

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          {shown ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-2xl">Quotation version {shown.versionNumber}</h3>
                <QuotationStatusBadge status={shown.displayStatus} customer />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
                <dt className="text-muted">Proposed delivery</dt><dd className="text-right">{formatDate(shown.proposedDeliveryDate)}</dd>
                {data.requestedDeliveryDate && <><dt className="text-muted">You requested</dt><dd className="text-right">{formatDate(data.requestedDeliveryDate)}</dd></>}
                {shown.validUntil && <><dt className="text-muted">Valid until</dt><dd className="text-right">{formatDate(shown.validUntil)}</dd></>}
              </dl>
              <QuotationBreakdown quotation={shown} />
              {shown.ownerMessage && (
                <div className="mt-4 rounded-input bg-cream p-4">
                  <p className="text-caption font-semibold uppercase">Message from AP Gift</p>
                  <p className="mt-1 whitespace-pre-line text-small">{shown.ownerMessage}</p>
                </div>
              )}
              {shown.id === current?.id && current.canDecide && (
                <div className="mt-5 flex flex-wrap gap-3">
                  <Button onClick={() => setDecision('ACCEPTED')}>Accept Quotation</Button>
                  <Button variant="secondary" onClick={() => setDecision('CHANGES_REQUESTED')}>Request Changes</Button>
                  <Button variant="ghost" onClick={() => setDecision('DECLINED')}>Decline</Button>
                </div>
              )}
              {current && shown.id !== current.id && <p className="mt-3 text-caption text-muted">This is an earlier version and cannot be accepted.</p>}
            </Card>
          ) : order.data && (
            <Card>
              <h3 className="text-2xl">Requested items</h3>
              <OrderItemsList items={order.data.items} />
            </Card>
          )}
          <Card>
            <QuotationHistory quotations={data.versions} selectedId={shown?.id} onSelect={setSelectedId} title="Earlier versions" />
            {data.versions.length === 0 && <p className="text-small text-muted">No quotation has been sent yet.</p>}
          </Card>
        </div>
        <Card className="h-fit">
          <h3 className="text-xl">Summary</h3>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
            <dt className="text-muted">Total</dt><dd className="text-right font-semibold">{shown ? formatMoney(shown.total) : 'Quote pending'}</dd>
            <dt className="text-muted">Payment</dt><dd className="text-right">{PAYMENT_METHOD_LABEL[data.paymentMethod]}</dd>
          </dl>
          <p className="mt-3 text-caption text-muted">Sending a quotation does not confirm your order. Nothing is charged until you accept.</p>
          {order.data?.designs?.length > 0 && <Link to="/account/designs" className="mt-3 inline-block text-small text-rose">Review mug designs</Link>}
          <div className="mt-4 flex flex-col gap-2 text-small">
            <Link to={`/account/orders/${encodeURIComponent(data.orderReference)}`}
              className={confirmedCardOrder ? 'inline-flex min-h-11 items-center justify-center rounded-input bg-rose px-4 text-button text-white' : 'text-rose'}>
              {confirmedCardOrder && order.data?.payment?.status !== 'PAID' ? 'Continue to payment' : 'Order details'}
            </Link>
            <Link to="/contact" className="text-rose">Contact AP Gift</Link>
          </div>
        </Card>
      </div>

      <Dialog open={decision != null} onClose={() => setDecision(null)} title={decision ? DIALOG[decision].title : ''}>
        {decision && (
          <>
            <p className="mt-2 text-small">{DIALOG[decision].text}</p>
            {decision === 'ACCEPTED' && current && <p className="mt-2 text-small font-semibold">Total {formatMoney(current.total)} · delivery {formatDate(current.proposedDeliveryDate)}</p>}
            {DIALOG[decision].label && <TextArea label={DIALOG[decision].label} rows={3} className="mt-3" value={message} required={needsMessage} onChange={(e) => setMessage(e.target.value)} />}
            <div className="mt-4 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setDecision(null)}>Back</Button>
              <Button disabled={busy || (needsMessage && message.trim().length < 3)} onClick={submit}>{DIALOG[decision].button}</Button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  )
}
