import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, SelectField, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { addDeliveryUpdate, assignCourier, changeDeliveryStatus, fetchDelivery, recordCourierCost, scheduleDelivery } from '../api/deliveryOpsApi.js'
import { deliveryStatus } from '../utils/deliveryStatus.js'
import { shortDate } from '../utils/deliveryDates.js'

const EVENT_LABEL = {
  CREATED: 'Record created',
  SCHEDULED: 'Delivery date confirmed',
  COURIER_ASSIGNED: 'Courier details',
  STATUS_CHANGED: 'Status changed',
  UPDATE: 'Courier update',
  COST_RECORDED: 'Courier cost',
}

/** A11 delivery record: confirmed date, courier details, handoff and status updates, private courier cost, history. */
export default function DeliveryDetailDialog({ reference, couriers, onClose, onChanged }) {
  const [detail, setDetail] = useState(null)
  const [state, setState] = useState({ busy: false, error: null, notice: null })

  useEffect(() => {
    fetchDelivery(reference).then(setDetail, (error) => setState({ busy: false, error, notice: null }))
  }, [reference])

  async function act(fn, notice) {
    setState({ busy: true, error: null, notice: null })
    try {
      setDetail(await fn())
      setState({ busy: false, error: null, notice })
      onChanged?.()
    } catch (error) {
      setState({ busy: false, error, notice: null })
    }
  }

  const row = detail?.row
  const closed = row && ['DELIVERED', 'CANCELLED'].includes(row.deliveryStatus)
  const version = row?.version ?? undefined
  return (
    <Dialog open onClose={onClose} title={`Delivery ${reference}`} className="w-[min(56rem,calc(100vw-2rem))]">
      {!detail ? (state.error ? <Alert tone="error">{state.error.message}</Alert> : <Spinner label="Loading delivery" />) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3 text-small">
            <StatusBadge tone={deliveryStatus(row.deliveryStatus).tone}>{deliveryStatus(row.deliveryStatus).label}</StatusBadge>
            <span className="text-muted">Order status: {row.orderStatus.replaceAll('_', ' ').toLowerCase()}</span>
            <span className="text-muted">Requested: {shortDate(row.requestedDate) || '—'}</span>
          </div>
          <dl className="grid gap-2 text-small sm:grid-cols-2">
            <div><dt className="text-muted">Recipient</dt><dd>{row.recipientName} · {detail.recipientPhone}</dd></div>
            <div><dt className="text-muted">Address</dt><dd>{detail.addressText}</dd></div>
            <div><dt className="text-muted">Delivery area</dt><dd>{row.deliveryArea} · charge {formatMoney(detail.deliveryCharge)}</dd></div>
            <div><dt className="text-muted">Latest customer update</dt><dd>{detail.latestCustomerMessage ?? '—'}</dd></div>
          </dl>
          {state.error && <Alert tone="error">{state.error.message}</Alert>}
          {state.notice && <Alert tone="success">{state.notice}</Alert>}
          {!closed && (
            <div className="grid gap-4 lg:grid-cols-2">
              {!row.handedOverAt && (
                <ScheduleForm row={row} busy={state.busy}
                  onSubmit={(body) => act(() => scheduleDelivery(reference, { ...body, version }), 'Delivery date saved.')} />
              )}
              <CourierForm row={row} couriers={couriers} busy={state.busy}
                onSubmit={(body) => act(() => assignCourier(reference, { ...body, version }), 'Courier details saved.')} />
              <StatusForm allowed={detail.allowedStatuses} busy={state.busy}
                onSubmit={(body) => act(() => changeDeliveryStatus(reference, { ...body, version }), 'Status updated.')} />
              <UpdateForm busy={state.busy}
                onSubmit={(body) => act(() => addDeliveryUpdate(reference, body), 'Update recorded.')} />
            </div>
          )}
          {closed && detail.allowedStatuses.length > 0 && (
            <StatusForm allowed={detail.allowedStatuses} busy={state.busy}
              onSubmit={(body) => act(() => changeDeliveryStatus(reference, { ...body, version }), 'Status updated.')} />
          )}
          {row.courierId && (
            <CostForm detail={detail} busy={state.busy}
              onSubmit={(body) => act(() => recordCourierCost(reference, { ...body, version }), 'Courier cost saved. Order costing updated.')} />
          )}
          <section>
            <h3 className="text-xl">Delivery history</h3>
            {detail.events.length === 0 ? <p className="text-small text-muted">No delivery record yet. Saving any detail above creates it.</p> : (
              <ol className="mt-2 flex flex-col gap-2 text-small">
                {detail.events.slice().reverse().map((e) => (
                  <li key={e.id} className="rounded-input border border-border p-3">
                    <p className="font-medium">
                      {EVENT_LABEL[e.type] ?? e.type}
                      {e.type === 'STATUS_CHANGED' && `: ${deliveryStatus(e.fromStatus).label} → ${deliveryStatus(e.toStatus).label}`}
                      <span className="ml-2 text-caption text-muted">{formatDate(e.occurredAt, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                    </p>
                    {e.customerMessage && <p>Customer sees: {e.customerMessage}</p>}
                    {e.internalNote && <p className="text-muted">Internal: {e.internalNote}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </Dialog>
  )
}

function Section({ title, children, onSubmit }) {
  return (
    <form className="flex flex-col gap-3 rounded-card border border-border p-4" onSubmit={(e) => { e.preventDefault(); onSubmit() }}>
      <h3 className="text-xl">{title}</h3>
      {children}
    </form>
  )
}

function ScheduleForm({ row, busy, onSubmit }) {
  const [date, setDate] = useState(row.confirmedDate ?? row.requestedDate ?? '')
  const [message, setMessage] = useState('')
  return (
    <Section title="Confirmed delivery date" onSubmit={() => onSubmit({ confirmedDate: date, customerMessage: message || null })}>
      <TextField label="Delivery date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      <TextField label="Message to customer (optional)" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} />
      <p className="text-caption text-muted">Delivery days, holidays, blocked dates and cake-area rules from Delivery Settings are checked by the server.</p>
      <Button type="submit" size="sm" className="self-start" loading={busy} disabled={!date}>Save Date</Button>
    </Section>
  )
}

function CourierForm({ row, couriers, busy, onSubmit }) {
  const active = couriers.filter((c) => c.active || c.id === row.courierId)
  const [courierId, setCourierId] = useState(row.courierId ? String(row.courierId) : '')
  const [tracking, setTracking] = useState(row.trackingReference ?? '')
  return (
    <Section title="Courier details" onSubmit={() => onSubmit({ courierId: Number(courierId), trackingReference: tracking || null })}>
      <SelectField label="Courier" required value={courierId} onChange={(e) => setCourierId(e.target.value)}
        options={[{ value: '', label: active.length ? 'Choose a courier' : 'Add couriers in Delivery Settings' }, ...active.map((c) => ({ value: String(c.id), label: c.name }))]} />
      <TextField label="Courier tracking reference (optional)" value={tracking} maxLength={80} onChange={(e) => setTracking(e.target.value)} />
      <Button type="submit" size="sm" className="self-start" loading={busy} disabled={!courierId}>Record Courier Details</Button>
    </Section>
  )
}

function StatusForm({ allowed, busy, onSubmit }) {
  const [status, setStatus] = useState('')
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [when, setWhen] = useState('')
  const value = allowed.includes(status) ? status : ''
  if (allowed.length === 0) return null
  return (
    <Section title="Update delivery status" onSubmit={() => onSubmit({
      status: value, customerMessage: message || null, internalNote: note || null,
      occurredAt: when ? new Date(when).toISOString() : null,
    })}>
      <SelectField label="New status" required value={value} onChange={(e) => setStatus(e.target.value)}
        options={[{ value: '', label: 'Choose a status' }, ...allowed.map((s) => ({ value: s, label: deliveryStatus(s).label }))]} />
      {value === 'HANDED_TO_COURIER' && <p className="text-caption text-muted">Handing over marks the order as dispatched and issues its stock.</p>}
      {value === 'DELIVERED' && <p className="text-caption text-muted">Delivered completes the order.</p>}
      <TextField label="When (optional, defaults to now)" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      <TextField label="Message to customer (optional)" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} />
      <TextArea label="Internal note (never shown to customers)" value={note} maxLength={500} rows={2} onChange={(e) => setNote(e.target.value)} />
      <Button type="submit" size="sm" className="self-start" loading={busy} disabled={!value}>Update Status</Button>
    </Section>
  )
}

function UpdateForm({ busy, onSubmit }) {
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  return (
    <Section title="Record a courier update" onSubmit={() => { onSubmit({ customerMessage: message || null, internalNote: note || null }); setMessage(''); setNote('') }}>
      <TextField label="Update for the customer" placeholder="Parcel at the local dispatch point" value={message} maxLength={300} onChange={(e) => setMessage(e.target.value)} />
      <TextArea label="Internal note" value={note} maxLength={500} rows={2} onChange={(e) => setNote(e.target.value)} />
      <Button type="submit" size="sm" variant="secondary" className="self-start" loading={busy} disabled={!message && !note}>Save Update</Button>
    </Section>
  )
}

function CostForm({ detail, busy, onSubmit }) {
  const [amount, setAmount] = useState(detail.courierCost ?? '')
  const [reason, setReason] = useState('')
  const changing = detail.courierCost != null
  return (
    <Section title="Actual courier cost (private)" onSubmit={() => onSubmit({ amount, reason: reason || null })}>
      <p className="text-caption text-muted">
        {changing ? `Recorded ${formatMoney(detail.courierCost)} on ${formatDate(detail.courierCostRecordedAt, { dateStyle: 'medium' })}. ` : ''}
        Used in order costing and profit. Never shown to customers.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField label="Amount (LKR)" required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        {changing && <TextField label="Reason for change" required value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} />}
      </div>
      <Button type="submit" size="sm" className="self-start" loading={busy} disabled={!/^\d+(\.\d{1,2})?$/.test(String(amount)) || (changing && !reason)}>
        {changing ? 'Change Cost' : 'Record Cost'}
      </Button>
    </Section>
  )
}
