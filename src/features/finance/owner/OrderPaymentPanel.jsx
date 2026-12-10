import { useState } from 'react'
import { Alert, Button, Card, Dialog, SelectField, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import {
  fetchOrderPayments,
  recordCourierRemittance,
  recordOrderPayment,
  recordRefund,
  rejectPaymentProof,
  verifyPaymentProof,
} from '../api/financeApi.js'
import PaymentStatusBadge from '../components/PaymentStatusBadge.jsx'
import PrivateFileButton from '../components/PrivateFileButton.jsx'
import { CUSTOMER_METHODS, customerMethodLabel } from '../utils/financeFormat.js'
import { amountProblem, newIdempotencyKey, PROOF_STATUS, todayInColombo } from '../utils/paymentFormat.js'

function Row({ label, children, strong }) {
  return <><dt className="text-muted">{label}</dt><dd className={strong ? 'text-right font-semibold' : 'text-right'}>{children}</dd></>
}

const TITLES = {
  payment: 'Record Payment',
  remittance: 'Record Courier Remittance',
  refund: 'Record Refund',
  verify: 'Verify Receipt',
  reject: 'Reject Receipt',
}

/** One dialog for every owner payment action. The idempotency key stays the same for retries of one action. */
function ActionDialog({ action, detail, onClose, onDone }) {
  const proof = action?.proof
  const [form, setForm] = useState({})
  const [key, setKey] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [last, setLast] = useState(null)
  if (action !== last) {
    setLast(action)
    setError(null)
    setKey(newIdempotencyKey())
    setForm({
      method: detail?.summary.paymentMethod ?? 'COD',
      amount: action?.type === 'verify' ? proof.amountReported : action?.type === 'refund' ? '' : detail?.summary.outstanding ?? '',
      date: action?.type === 'verify' ? proof.paymentDate : todayInColombo(),
      reference: '', notes: '', reason: '', courierName: '', courierFee: '',
    })
  }
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const type = action?.type
  const ref = detail?.orderReference

  async function submit(e) {
    e.preventDefault()
    const problem = type !== 'reject' ? amountProblem(form.amount) : null
    if (problem) return setError({ message: problem })
    if ((type === 'refund' || type === 'reject') && !form.reason.trim()) return setError({ message: 'A reason is required.' })
    if (type === 'remittance' && !form.courierName.trim()) return setError({ message: 'Enter the courier name.' })
    setBusy(true)
    setError(null)
    try {
      if (type === 'payment') {
        await recordOrderPayment(ref, { method: form.method, amount: form.amount, receivedOn: form.date, reference: form.reference || null, notes: form.notes || null }, key)
      } else if (type === 'remittance') {
        await recordCourierRemittance(ref, { amountCollected: form.amount, courierFee: form.courierFee || null, courierName: form.courierName, receivedOn: form.date, reference: form.reference || null, notes: form.notes || null }, key)
      } else if (type === 'refund') {
        await recordRefund(ref, { method: form.method, amount: form.amount, refundedOn: form.date, reference: form.reference || null, reason: form.reason }, key)
      } else if (type === 'verify') {
        await verifyPaymentProof(ref, proof.id, { amount: form.amount, receivedOn: form.date, notes: form.notes || null }, `proof-verify:${proof.id}`)
      } else if (type === 'reject') {
        await rejectPaymentProof(ref, proof.id, form.reason)
      }
      onDone()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!action} onClose={onClose} title={TITLES[type] ?? ''}>
      {action && (
        <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
          {type === 'verify' && (
            <Alert tone="info">Check that LKR {proof.amountReported} (reference {proof.transactionReference}) is in the shop’s bank account. Enter the amount actually received if it differs.</Alert>
          )}
          {type === 'reject' && <Alert tone="info">The customer sees this reason. No payment is recorded.</Alert>}
          {type === 'remittance' && <Alert tone="info">Enter the full amount the customer paid the courier. A fee the courier kept is recorded as the order’s courier cost, not as a customer payment.</Alert>}
          {type === 'refund' && <Alert tone="info">Record a refund only after the money has been given back. It reduces the amount paid and is kept in the audit log.</Alert>}
          {type === 'refund' && detail.summary.paymentMethod === 'STRIPE' && (
            <Alert tone="info">Issue the refund in the Stripe sandbox first. Then enter its refund ID here.</Alert>
          )}
          {(type === 'payment' || type === 'refund' && detail.summary.paymentMethod !== 'STRIPE') && (
            <SelectField label={type === 'refund' ? 'Refunded by' : 'Received by'} value={form.method} onChange={(e) => set({ method: e.target.value })} options={CUSTOMER_METHODS.filter((m) => m.value !== 'STRIPE')} />
          )}
          {type !== 'reject' && (
            <TextField label={type === 'remittance' ? 'Amount collected from customer (LKR)' : 'Amount (LKR)'} inputMode="decimal" required value={form.amount} onChange={(e) => set({ amount: e.target.value })} />
          )}
          {type === 'remittance' && (
            <>
              <TextField label="Courier" required maxLength={100} value={form.courierName} onChange={(e) => set({ courierName: e.target.value })} />
              <TextField label="Courier fee kept (LKR, optional)" inputMode="decimal" value={form.courierFee} onChange={(e) => set({ courierFee: e.target.value })} />
            </>
          )}
          {type !== 'reject' && (
            <TextField label={type === 'refund' ? 'Refund date' : 'Date received'} type="date" max={todayInColombo()} required value={form.date} onChange={(e) => set({ date: e.target.value })} />
          )}
          {['payment', 'remittance', 'refund'].includes(type) && (
            <TextField label={type === 'refund' && form.method === 'STRIPE' ? 'Stripe refund ID' : 'Reference (optional)'}
              required={type === 'refund' && form.method === 'STRIPE'} maxLength={100} value={form.reference}
              onChange={(e) => set({ reference: e.target.value })} />
          )}
          {(type === 'refund' || type === 'reject') && (
            <TextArea label="Reason" required rows={2} maxLength={300} value={form.reason} onChange={(e) => set({ reason: e.target.value })} />
          )}
          {['payment', 'remittance', 'verify'].includes(type) && (
            <TextArea label="Notes (optional)" rows={2} maxLength={300} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          )}
          {error && <Alert tone="error">{error.message}</Alert>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={busy} variant={type === 'reject' ? 'danger' : 'primary'}>{TITLES[type]}</Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}

/**
 * Owner payment panel for one order (A10 detail, embedded in A04): balance, receipts to verify or reject, the
 * payment ledger, and record payment / courier remittance / refund actions. Balances come from Module 7 only.
 */
export default function OrderPaymentPanel({ orderReference, onChanged, title = 'Payments' }) {
  const remote = useRemote(() => fetchOrderPayments(orderReference), orderReference)
  const [action, setAction] = useState(null)
  const d = remote.data
  const done = () => { setAction(null); remote.reload(); onChanged?.() }

  return (
    <Card>
      <h2 className="text-2xl">{title}</h2>
      {remote.error && <Alert tone="error" className="mt-3">{remote.error.message}</Alert>}
      {!d ? <Spinner label="Loading payments" /> : d.totalPayments == null ? (
        <p className="mt-2 text-small text-muted">No payment is due yet. A custom order is payable only after the customer accepts the quotation.</p>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
            <Row label="Method">{customerMethodLabel(d.summary.paymentMethod)}</Row>
            <Row label="Payment status"><PaymentStatusBadge status={d.summary.status} /></Row>
            <Row label="Amount due">{formatMoney(d.summary.amountDue)}</Row>
            <Row label="Verified payments">{formatMoney(d.totalPayments)}</Row>
            <Row label="Refunds">{formatMoney(d.totalRefunds)}</Row>
            <Row label="Net paid">{formatMoney(d.summary.amountPaid)}</Row>
            <Row label="Outstanding" strong>{formatMoney(d.summary.outstanding)}</Row>
          </dl>
          <p className="mt-2 text-caption text-muted">Outstanding = amount due − (verified payments − refunds). A submitted receipt is not a payment until you verify it.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {d.canRecordPayment && <Button size="sm" onClick={() => setAction({ type: 'payment' })}>Record Payment</Button>}
            {d.canRecordRemittance && <Button size="sm" variant="secondary" onClick={() => setAction({ type: 'remittance' })}>Courier Remittance</Button>}
            {d.canRefund && <Button size="sm" variant="ghost" onClick={() => setAction({ type: 'refund' })}>Record Refund</Button>}
          </div>

          {d.proofs.length > 0 && (
            <div className="mt-5">
              <h3 className="text-label font-semibold">Bank transfer receipts</h3>
              <ul className="mt-2 flex flex-col gap-3">
                {d.proofs.map((p) => {
                  const s = PROOF_STATUS[p.status] ?? { label: p.status, tone: 'neutral' }
                  return (
                    <li key={p.id} className="rounded-input border border-border p-3 text-small">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">{formatMoney(p.amountReported)} · {p.transactionReference}</span>
                        <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                      </div>
                      <p className="text-caption text-muted">Transferred {formatDate(p.paymentDate)} · submitted {formatDate(p.submittedAt, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                      {p.reviewNote && <p className="text-caption text-danger">Reason: {p.reviewNote}</p>}
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <PrivateFileButton url={p.fileUrl} label={p.fileName ?? 'View receipt'} />
                        {p.status === 'SUBMITTED' && (
                          <>
                            <Button size="sm" onClick={() => setAction({ type: 'verify', proof: p })}>Verify</Button>
                            <Button size="sm" variant="secondary" onClick={() => setAction({ type: 'reject', proof: p })}>Reject</Button>
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div className="mt-5">
            <h3 className="text-label font-semibold">Payment ledger</h3>
            {d.ledger.length === 0 ? <p className="mt-1 text-small text-muted">No payments recorded yet.</p> : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[420px] text-small">
                  <thead className="text-left text-muted"><tr><th className="py-1 pr-2 font-normal">Date</th><th className="py-1 pr-2 font-normal">Type</th><th className="py-1 pr-2 font-normal">Details</th><th className="py-1 text-right font-normal">Amount</th></tr></thead>
                  <tbody className="divide-y divide-border">
                    {d.ledger.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2 pr-2">{formatDate(t.receivedOn)}</td>
                        <td className="py-2 pr-2">{t.kind === 'REFUND' ? 'Refund' : t.channel === 'COURIER_REMITTANCE' ? 'Courier remittance' : customerMethodLabel(t.method)}</td>
                        <td className="py-2 pr-2 text-caption text-muted">
                          {[t.reference, t.courierName && `Courier ${t.courierName}`, t.courierFee && `fee ${formatMoney(t.courierFee)}`, t.proofId && 'verified receipt', t.notes].filter(Boolean).join(' · ') || '—'}
                        </td>
                        <td className={t.kind === 'REFUND' ? 'py-2 text-right text-danger' : 'py-2 text-right'}>{t.kind === 'REFUND' ? '−' : ''}{formatMoney(t.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
      <ActionDialog action={action} detail={d} onClose={() => setAction(null)} onDone={done} />
    </Card>
  )
}
