import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Dialog, EmptyState, SelectField, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import {
  fetchProviderPayable,
  fetchProviderPayables,
  fetchSupplierPayable,
  fetchSupplierPayables,
  payProvider,
  paySupplier,
  voidPayablePayment,
} from '../api/financeApi.js'
import { PAYABLE_STATUS, PAYOUT_METHODS, payoutLabel, todayInColombo } from '../utils/financeFormat.js'
import { amountProblem, newIdempotencyKey } from '../utils/paymentFormat.js'

const STATUS_FILTERS = [
  { value: 'OPEN', label: 'Outstanding' },
  { value: '', label: 'All' },
  { value: 'NOT_PAID', label: 'Not paid' },
  { value: 'PARTIALLY_PAID', label: 'Partially paid' },
  { value: 'PAID', label: 'Paid' },
]

const CONFIG = {
  SUPPLIER: {
    list: fetchSupplierPayables, detail: fetchSupplierPayable, pay: paySupplier,
    source: 'Purchase', payee: 'Supplier', link: (p) => `/owner/purchases/${p.sourceId}`,
    empty: 'Supplier purchases recorded in Purchases appear here with what is owed.',
  },
  SERVICE_PROVIDER: {
    list: fetchProviderPayables, detail: fetchProviderPayable, pay: payProvider,
    source: 'Job', payee: 'Service provider', link: (p) => `/owner/jobs/${p.sourceId}`,
    empty: 'Outsourced jobs appear here once their actual cost is recorded in Customization and Outsourced Jobs.',
  },
}

function PayableBadge({ status }) {
  const s = PAYABLE_STATUS[status] ?? { label: status, tone: 'neutral' }
  return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
}

function PayableDialog({ type, payable, onClose, onChanged }) {
  const cfg = CONFIG[type]
  const id = payable?.sourceId
  const remote = useRemote(() => (id ? cfg.detail(id) : Promise.resolve(null)), `${type}-${id}`)
  const [form, setForm] = useState({ amount: '', paidOn: todayInColombo(), method: 'BANK_TRANSFER', reference: '', notes: '' })
  const [key, setKey] = useState(newIdempotencyKey())
  const [voiding, setVoiding] = useState(null)
  const [reason, setReason] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const d = remote.data
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  async function pay(e) {
    e.preventDefault()
    const problem = amountProblem(form.amount)
    if (problem) return setError({ message: problem })
    setBusy(true)
    setError(null)
    try {
      await cfg.pay(id, { ...form, reference: form.reference || null, notes: form.notes || null }, key)
      setKey(newIdempotencyKey())
      setForm((f) => ({ ...f, amount: '', reference: '', notes: '' }))
      remote.reload()
      onChanged()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  async function confirmVoid() {
    if (!reason.trim()) return setError({ message: 'Give the reason for voiding.' })
    setBusy(true)
    setError(null)
    try {
      await voidPayablePayment(voiding.id, reason)
      setVoiding(null)
      setReason('')
      remote.reload()
      onChanged()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!payable} onClose={onClose} title={payable ? `${cfg.source} ${payable.sourceReference}` : ''} className="w-[min(44rem,calc(100vw-2rem))]">
      {!d ? <Spinner label="Loading" /> : (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-2 text-small">
            <dt className="text-muted">{cfg.payee}</dt><dd className="text-right">{d.payable.payeeName}</dd>
            <dt className="text-muted">Amount owed</dt><dd className="text-right">{formatMoney(d.payable.amountDue)}</dd>
            <dt className="text-muted">Paid</dt><dd className="text-right">{formatMoney(d.payable.paid)}</dd>
            <dt className="font-semibold">Outstanding</dt><dd className="text-right font-semibold">{formatMoney(d.payable.outstanding)}</dd>
            <dt className="text-muted">Status</dt><dd className="text-right"><PayableBadge status={d.payable.status} /></dd>
          </dl>
          {Number(d.payable.outstanding) > 0 && (
            <form className="grid gap-3 rounded-input border border-border p-3 sm:grid-cols-2" onSubmit={pay} noValidate>
              <TextField label="Amount (LKR)" inputMode="decimal" required value={form.amount} onChange={(e) => set({ amount: e.target.value })} hint="Partial payments are allowed" />
              <TextField label="Paid on" type="date" max={todayInColombo()} required value={form.paidOn} onChange={(e) => set({ paidOn: e.target.value })} />
              <SelectField label="Method" value={form.method} onChange={(e) => set({ method: e.target.value })} options={PAYOUT_METHODS} />
              <TextField label="Reference (optional)" maxLength={100} value={form.reference} onChange={(e) => set({ reference: e.target.value })} />
              <TextArea label="Notes (optional)" rows={2} maxLength={500} className="sm:col-span-2" value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
              <div className="sm:col-span-2 flex justify-end"><Button type="submit" loading={busy && !voiding}>Record Payment</Button></div>
            </form>
          )}
          {error && <Alert tone="error">{error.message}</Alert>}
          <div>
            <h3 className="text-label font-semibold">Payment history</h3>
            {d.payments.length === 0 ? <p className="text-small text-muted">No payments yet.</p> : (
              <ul className="mt-2 flex flex-col gap-2 text-small">
                {d.payments.map((p) => (
                  <li key={p.id} className={p.status === 'VOIDED' ? 'rounded-input border border-border p-2 text-muted line-through decoration-1' : 'rounded-input border border-border p-2'}>
                    <div className="flex flex-wrap justify-between gap-2">
                      <span>{formatDate(p.paidOn)} · {payoutLabel(p.method)}{p.reference ? ` · ${p.reference}` : ''}</span>
                      <span className="font-semibold">{formatMoney(p.amount)}</span>
                    </div>
                    {p.status === 'VOIDED' ? <span className="block text-caption no-underline">Voided: {p.voidReason}</span>
                      : <button type="button" className="text-caption text-danger" onClick={() => { setVoiding(p); setError(null) }}>Void payment</button>}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {voiding && (
            <div className="rounded-input border border-danger/30 p-3">
              <TextArea label={`Reason for voiding ${formatMoney(voiding.amount)}`} rows={2} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
              <div className="mt-2 flex justify-end gap-2">
                <Button size="sm" variant="secondary" onClick={() => setVoiding(null)}>Keep</Button>
                <Button size="sm" variant="danger" loading={busy} onClick={confirmVoid}>Void Payment</Button>
              </div>
            </div>
          )}
          <div className="flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>
        </div>
      )}
    </Dialog>
  )
}

/** Supplier payments (against purchases) or service provider payments (against jobs with a recorded actual cost). */
export default function PayablesTab({ type }) {
  const cfg = CONFIG[type]
  const [status, setStatus] = useState('OPEN')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(null)
  const [page, setPage] = useState(0)
  const remote = useRemote(() => cfg.list({ status, q }), `${type}-${status}-${q}`)
  const rows = remote.data
  const totalPages = rows ? Math.ceil(rows.length / 10) : 0
  const pagedRows = rows?.slice(page * 10, (page + 1) * 10) ?? []
  return (
    <div className="flex flex-col gap-4">
      <form className="grid gap-3 rounded-card border border-border bg-surface p-4 md:grid-cols-[1fr_220px]" onSubmit={(e) => { e.preventDefault(); setPage(0); setQ(new FormData(e.currentTarget).get('q')) }}>
        <TextField label="Search" name="q" defaultValue={q} placeholder={`${cfg.source}, ${cfg.payee.toLowerCase()} or order reference`} />
        <SelectField label="Payment status" value={status} onChange={(e) => { setPage(0); setStatus(e.target.value) }} options={STATUS_FILTERS} />
      </form>
      {remote.error && <Alert tone="error">{remote.error.message}</Alert>}
      {!rows ? <Spinner label="Loading" /> : rows.length === 0 ? <EmptyState title="Nothing to show" description={cfg.empty} /> : (
        <div className="overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[860px] text-small">
            <thead className="bg-rose-pale text-left">
              <tr>{[cfg.source, cfg.payee, 'Date', 'Owed', 'Paid', 'Outstanding', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedRows.map((p) => (
                <tr key={p.sourceId}>
                  <td className="px-4 py-3"><Link className="font-semibold text-rose" to={cfg.link(p)}>{p.sourceReference}</Link>{p.linkedOrderReference && <span className="block text-caption text-muted">Order {p.linkedOrderReference}</span>}</td>
                  <td className="px-4 py-3">{p.payeeName}</td>
                  <td className="px-4 py-3">{formatDate(p.sourceDate)}</td>
                  <td className="px-4 py-3">{formatMoney(p.amountDue)}</td>
                  <td className="px-4 py-3">{formatMoney(p.paid)}</td>
                  <td className="px-4 py-3 font-semibold">{formatMoney(p.outstanding)}</td>
                  <td className="px-4 py-3"><PayableBadge status={p.status} /></td>
                  <td className="px-4 py-3"><Button size="sm" variant="secondary" onClick={() => setOpen(p)}>{Number(p.outstanding) > 0 ? 'Pay' : 'History'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {totalPages > 1 && (
        <div className="mt-1 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      <PayableDialog key={open ? `${type}-${open.sourceId}` : 'none'} type={type} payable={open} onClose={() => setOpen(null)} onChanged={remote.reload} />
    </div>
  )
}
