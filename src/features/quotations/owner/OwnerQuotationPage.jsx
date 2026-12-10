import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { OrderCostingPanel } from '../../finance'
import { Alert, Button, Card, Dialog, Spinner, TextArea } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { changeOrderStatus, fetchOwnerOrder, OrderItemsList, OrderStatusBadge } from '../../orders'
import { getOwnerDesign } from '../../personalization/api/cartApi.js'
import OwnerDesignPanel from '../../personalization/owner/OwnerDesignPanel.jsx'
import PrivateImage from '../../personalization/components/PrivateImage.jsx'
import {
  createQuotationVersion,
  fetchOrderQuotations,
  saveQuotationDraft,
  sendQuotation,
  validateQuotation,
} from '../api/quotationApi.js'
import QuotationBreakdown from '../components/QuotationBreakdown.jsx'
import QuotationHistory from '../components/QuotationHistory.jsx'
import QuotationStatusBadge from '../components/QuotationStatusBadge.jsx'
import { draftBody, draftState, draftTotals } from '../utils/quotationDraft.js'
import QuotationEditor from './QuotationEditor.jsx'

const CLOSED = ['CANCELLED', 'DECLINED']
const draftSignature = (state) => JSON.stringify(draftBody(state, null))

function DesignSection({ link }) {
  const [design, setDesign] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { getOwnerDesign(link.designId).then(setDesign, setError) }, [link.designId])
  return (
    <div className="mt-3">
      <p className="text-small font-semibold">{link.itemTitle}</p>
      {error && <Alert tone="error">{error.message}</Alert>}
      {design && <OwnerDesignPanel design={design} onChange={setDesign} />}
    </div>
  )
}

/** Reference images and notes the customer uploaded with the request. */
function References({ order }) {
  const files = order.items.flatMap((i) => i.customization.filter((c) => c.fileUrl).map((c) => ({ ...c, item: i.title })))
  return (
    <>
      {files.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-4">
          {files.map((f) => (
            <figure key={`${f.item}-${f.key}`} className="w-40">
              <PrivateImage url={f.fileUrl} contentType={f.contentType} alt={`${f.label} for ${f.item}`} className="h-28 w-40 rounded-input object-cover" />
              <figcaption className="mt-1 text-caption text-muted">{f.label} · {f.item}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {order.delivery.instructions && <p className="mt-3 text-small">Customer note: {order.delivery.instructions}</p>}
      {order.recipient.giftMessage && <p className="text-small">Gift message: “{order.recipient.giftMessage}”</p>}
    </>
  )
}

/** A05 Custom Order Review and Quotation (43:36892). */
export default function OwnerQuotationPage() {
  const { reference } = useParams()
  const order = useRemote(() => fetchOwnerOrder(reference), reference)
  const quotes = useRemote(() => fetchOrderQuotations(reference), reference)
  const [editState, setEditing] = useState(null) // { id, version, state } of the open draft
  const [selectedId, setSelectedId] = useState(null)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [validation, setValidation] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [reason, setReason] = useState('')
  const [autoSaveStatus, setAutoSaveStatus] = useState('saved')
  const latestEditingRef = useRef(null)
  const savedDraftRef = useRef(null)
  const savedDraftResponseRef = useRef(null)
  const saveQueueRef = useRef(Promise.resolve())

  const list = quotes.data
  const draft = list?.quotations.find((q) => q.status === 'DRAFT')
  const requestedItems = order.data?.order?.items ?? []
  // Only trust the edit state while it belongs to the current draft. After a send the reloaded list has
  // no draft, so this is null in the same render (reading draft.* there crashed the page).
  const editing = draft && editState?.id === draft.id ? editState : null
  if (draft && order.data && !editing) {
    setEditing({ id: draft.id, version: draft.version, state: draftState(draft, requestedItems) })
    setValidation(null)
  }
  if (!draft && editState) setEditing(null)

  useEffect(() => {
    latestEditingRef.current = editing
  }, [editing])

  const persistLatestDraft = useCallback((force = false) => {
    const request = saveQueueRef.current.catch(() => {}).then(async () => {
      const current = latestEditingRef.current
      if (!current) return null
      const signature = draftSignature(current.state)
      const alreadySaved = savedDraftRef.current?.id === current.id
        && savedDraftRef.current.signature === signature
      if (alreadySaved && !force) {
        return { quotation: savedDraftResponseRef.current, signature }
      }

      setAutoSaveStatus('saving')
      const quotation = await saveQuotationDraft(current.id, draftBody(current.state, current.version))
      savedDraftRef.current = { id: current.id, signature }
      savedDraftResponseRef.current = quotation
      const latest = latestEditingRef.current
      if (latest?.id === quotation.id) {
        const next = { ...latest, version: quotation.version }
        latestEditingRef.current = next
        setEditing((value) => value?.id === quotation.id ? { ...value, version: quotation.version } : value)
        setAutoSaveStatus(draftSignature(next.state) === signature ? 'saved' : 'unsaved')
      }
      return { quotation, signature }
    }).catch((saveError) => {
      setAutoSaveStatus('error')
      throw saveError
    })
    saveQueueRef.current = request.catch(() => {})
    return request
  }, [])

  useEffect(() => {
    if (!editing || !draft?.canEdit) return
    const signature = draftSignature(editing.state)
    if (savedDraftRef.current?.id !== editing.id) {
      savedDraftRef.current = { id: editing.id, signature: draftSignature(draftState(draft)) }
      savedDraftResponseRef.current = draft
    }
    if (savedDraftRef.current.signature === signature) {
      setAutoSaveStatus('saved')
      return
    }

    setAutoSaveStatus('unsaved')
    setError(null)
    const timer = setTimeout(() => {
      persistLatestDraft().catch(setError)
    }, 700)
    return () => clearTimeout(timer)
  }, [draft, editing, persistLatestDraft])

  if (order.error) return <Alert tone="error">{order.error.status === 404 ? 'Order not found.' : order.error.message}</Alert>
  if (quotes.error) return <Alert tone="error">{quotes.error.message}</Alert>
  if (!order.data || !list) return <Spinner label="Loading request" />
  const o = order.data.order
  const selected = list.quotations.find((q) => q.id === selectedId) ?? list.quotations.find((q) => q.status !== 'DRAFT')
  const summary = editing ? { ...draftTotals(editing.state), charges: editing.state.charges, items: [] } : selected

  async function run(name, action, message) {
    setBusy(name)
    setError(null)
    setNotice(null)
    try {
      await action()
      if (message) setNotice(message)
      quotes.reload()
      order.reload()
      return true
    } catch (err) {
      setError(err)
      return false
    } finally {
      setBusy(null)
    }
  }

  async function check() {
    setBusy('check')
    setError(null)
    try {
      const saved = await persistLatestDraft(true)
      if (!saved) return
      const current = latestEditingRef.current
      if (current?.id === saved.quotation.id && draftSignature(current.state) === saved.signature) {
        const state = draftState(saved.quotation, o.items)
        const next = { ...current, version: saved.quotation.version, state }
        latestEditingRef.current = next
        savedDraftRef.current = { id: next.id, signature: draftSignature(state) }
        savedDraftResponseRef.current = saved.quotation
        setEditing(next)
      }
      setValidation(await validateQuotation(saved.quotation.id))
    } catch (err) {
      setError(err)
    } finally {
      setBusy(null)
    }
  }
  async function send() {
    const ok = await run('send', async () => {
      const saved = await persistLatestDraft()
      if (!saved) return
      await sendQuotation(saved.quotation.id, { version: saved.quotation.version })
    }, 'Quotation sent. The order is confirmed only after the customer accepts it.')
    if (ok) {
      // Show the version just sent (the newest non-draft) once the list reloads.
      setDialog(null)
      setSelectedId(null)
      setValidation(null)
    }
  }

  const previewQuotation = editing ? {
    ...draftTotals(editing.state),
    items: editing.state.lines.map((l, i) => ({ lineNumber: i + 1, title: l.title, quantity: l.quantity, substitution: l.substitution, note: l.note, lineTotal: (Number(l.unitPrice || 0) * Number(l.quantity || 0)).toFixed(2) })),
    charges: editing.state.charges.map((c) => ({ type: c.type, label: c.label, amount: c.amount || '0.00' })),
  } : null
  const canDecline = ['SUBMITTED', 'UNDER_REVIEW', 'AWAITING_CUSTOMER_ACCEPTANCE'].includes(o.status)

  return (
    <div>
      <nav className="text-small"><Link to="/owner/orders" className="text-rose">← Orders</Link><span className="text-muted"> / <Link to={`/owner/orders/${o.reference}`} className="text-rose">{o.reference}</Link> / Review request</span></nav>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">{o.reference}</h1>
          <p className="text-small text-muted">Custom request · Submitted {formatDate(o.placedAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OrderStatusBadge status={o.status} />
          {canDecline && <Button variant="secondary" onClick={() => setDialog('decline')}>Decline Request</Button>}
        </div>
      </div>
      {error && <Alert tone="error" className="mt-4">{error.message}</Alert>}
      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}
      {o.orderType !== 'CUSTOM' && <Alert tone="info" className="mt-4">Standard orders are confirmed at checkout and have no quotation.</Alert>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-2xl">Request and personalization</h2>
            <p className="mt-2 text-small font-semibold">{o.customer.name} · {o.customer.email ?? o.customer.phone}</p>
            <p className="text-small text-muted">{o.customer.phone} · Recipient: {o.recipient.name}</p>
            <p className="text-small">Requested delivery: {formatDate(o.delivery.requestedDate)} · {o.delivery.areaName ?? o.delivery.district}</p>
            <OrderItemsList items={o.items} />
            <References order={o} />
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl">Quotation items</h2>
                {editing && <p className="text-small text-rose">Version {draft.versionNumber} · Draft{draft.basedOnVersion ? ` (revision of version ${draft.basedOnVersion})` : ''}</p>}
                {!editing && selected && <p className="text-small text-rose">Version {selected.versionNumber} · <QuotationStatusBadge status={selected.displayStatus} /></p>}
              </div>
              {list.canCreateVersion && (
                <Button loading={busy === 'create'} onClick={() => run('create', () => createQuotationVersion(o.reference))}>
                  {list.quotations.length ? 'Create Revised Version' : 'Start Quotation'}
                </Button>
              )}
            </div>
            {!list.canCreateVersion && !editing && list.createBlockedReason && <p className="mt-2 text-small text-muted">{list.createBlockedReason}</p>}
            {editing ? (
              <div className="mt-4">
                <QuotationEditor state={editing.state} orderItems={o.items} onChange={(state) => {
                  const next = { ...editing, state }
                  latestEditingRef.current = next
                  setEditing(next)
                }}
                  disabled={!draft.canEdit} onCheckAvailability={check} checking={busy === 'check'} />
                {validation && (
                  <Alert tone={validation.ok ? 'success' : 'error'} className="mt-4" title={validation.ok ? 'Ready to send' : 'Not ready to send'}>
                    {validation.deliveryOk ? `Delivery date available (earliest ${formatDate(validation.earliestDate)}).` : validation.deliveryMessage}
                    {validation.lines.filter((l) => !l.ok).map((l) => <span key={l.lineNumber} className="block">{l.title}: {l.message}</span>)}
                  </Alert>
                )}
              </div>
            ) : selected ? (
              <div className="mt-4">
                <QuotationBreakdown quotation={selected} />
                {selected.ownerMessage && <p className="mt-3 text-small text-muted">Message sent: {selected.ownerMessage}</p>}
                <p className="mt-2 text-small text-muted">Proposed delivery {formatDate(selected.proposedDeliveryDate)}{selected.validUntil ? ` · valid until ${formatDate(selected.validUntil)}` : ''}</p>
              </div>
            ) : (
              <p className="mt-3 text-small text-muted">No quotation yet. Start one from the customer’s request.</p>
            )}
          </Card>

          {list.quotations.length > 0 && (
            <Card>
              <QuotationHistory quotations={list.quotations} selectedId={selected?.id} onSelect={(id) => setSelectedId(id)} title="Quotation revision history" />
              <p className="mt-2 text-caption text-muted">Sent versions are kept unchanged. Revisions always create a new version.</p>
            </Card>
          )}

          {o.designs.length > 0 && (
            <Card>
              <h2 className="text-2xl">Mug design approval</h2>
              <p className="text-small text-muted">Printing stays blocked until the customer approves the current design version.</p>
              {o.designs.map((d) => <DesignSection key={d.itemReference} link={d} />)}
            </Card>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <h2 className="text-2xl">Quotation summary</h2>
            <p className="text-caption font-semibold uppercase text-rose">Customer-facing prices</p>
            {summary ? (
              <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
                <dt className="text-muted">Product subtotal</dt><dd className="text-right">{formatMoney(summary.itemsSubtotal)}</dd>
                {summary.charges.map((c, i) => <div key={i} className="contents"><dt className="text-muted">{c.label}</dt><dd className="text-right">{formatMoney(c.amount || '0')}</dd></div>)}
                <dt className="border-t border-border pt-2 font-semibold">Final quotation total</dt><dd className="border-t border-border pt-2 text-right text-xl font-semibold">{formatMoney(summary.total)}</dd>
              </dl>
            ) : <p className="mt-2 text-small text-muted">No quotation yet.</p>}
            <p className="mt-2 text-caption text-muted">No payment is due before the customer accepts.</p>
          </Card>
          {editing && draft.canEdit && (
            <Card>
              <h2 className="text-2xl">Quotation actions</h2>
              <div className="mt-3 flex flex-col gap-3">
                <p className="text-caption text-muted" role="status" aria-live="polite">
                  {autoSaveStatus === 'saving' && 'Saving changes…'}
                  {autoSaveStatus === 'unsaved' && 'Changes will save automatically.'}
                  {autoSaveStatus === 'saved' && 'All changes saved.'}
                  {autoSaveStatus === 'error' && 'Auto-save failed. Check the error above and try again.'}
                </p>
                <Button variant="secondary" onClick={() => setDialog('preview')}>Preview Quotation</Button>
                <Button loading={busy === 'send'} onClick={() => setDialog('send')}>Send Quotation</Button>
              </div>
              <p className="mt-3 text-caption text-muted">Sending re-checks stock and the delivery date. The order is confirmed only when the customer accepts the current valid version.</p>
            </Card>
          )}
          <OrderCostingPanel orderReference={o.reference} />
          <Link to={`/owner/jobs?order=${encodeURIComponent(o.reference)}`} className="inline-flex h-11 items-center justify-center rounded-input border border-rose px-5 text-button text-rose">Outsourced Jobs for this Order</Link>
        </aside>
      </div>

      <Dialog open={dialog === 'preview'} onClose={() => setDialog(null)} title="Customer preview">
        <p className="text-small text-muted">This is how the customer will see the quotation (unsaved changes included).</p>
        <div className="mt-3"><QuotationBreakdown quotation={previewQuotation} /></div>
        {editing?.state.ownerMessage && <p className="mt-3 rounded-input bg-rose-pale p-3 text-small">{editing.state.ownerMessage}</p>}
        <p className="mt-2 text-small">Proposed delivery: {editing?.state.proposedDeliveryDate ? formatDate(editing.state.proposedDeliveryDate) : 'not set'}</p>
      </Dialog>
      <Dialog open={dialog === 'send'} onClose={() => setDialog(null)} title="Send this quotation?">
        <p className="text-small text-muted">The customer can accept, request changes or decline. Earlier sent versions can no longer be accepted.</p>
        <div className="mt-3"><QuotationBreakdown quotation={previewQuotation} compact /></div>
        {error && <Alert tone="error" className="mt-3">{error.message}</Alert>}
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDialog(null)}>Keep Editing</Button>
          <Button loading={busy === 'send'} onClick={send}>Send Quotation</Button>
        </div>
      </Dialog>
      <Dialog open={dialog === 'decline'} onClose={() => setDialog(null)} title="Decline this request?">
        <p className="text-small text-muted">The customer sees the reason. Open quotations can no longer be accepted.</p>
        <TextArea label="Reason (shown to the customer)" rows={3} className="mt-3" value={reason} onChange={(e) => setReason(e.target.value)} />
        {error && <Alert tone="error" className="mt-3">{error.message}</Alert>}
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setDialog(null)}>Keep Request</Button>
          <Button variant="danger" loading={busy === 'decline'} disabled={reason.trim().length < 3}
            onClick={async () => { if (await run('decline', () => changeOrderStatus(o.reference, { status: 'DECLINED', note: reason.trim(), version: order.data.owner.version }), 'Request declined.')) setDialog(null) }}>
            Decline Request
          </Button>
        </div>
      </Dialog>
      {CLOSED.includes(o.status) && <Alert tone="info" className="mt-6">This request is {o.status.toLowerCase()}. Quotation history stays available.</Alert>}
    </div>
  )
}
