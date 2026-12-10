import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, EmptyState, SelectField, Spinner, Tabs, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { fetchCustomerPayments, fetchProofQueue } from '../api/financeApi.js'
import PaymentStatusBadge from '../components/PaymentStatusBadge.jsx'
import PrivateFileButton from '../components/PrivateFileButton.jsx'
import { CUSTOMER_METHODS, customerMethodLabel } from '../utils/financeFormat.js'
import { PAYMENT_STATUS } from '../utils/paymentFormat.js'
import FinancialSummaryPanel from './FinancialSummaryPanel.jsx'
import PayablesTab from './PayablesTab.jsx'

const TABS = [
  { value: 'customers', label: 'Customer Payments' },
  { value: 'receipts', label: 'Receipts to Verify' },
  { value: 'suppliers', label: 'Supplier Payments' },
  { value: 'providers', label: 'Service Provider Payments' },
  { value: 'summary', label: 'Financial Summary' },
]

const orderLink = (ref) => `/owner/payments/orders/${encodeURIComponent(ref)}`

function CustomerPayments({ params, setParam }) {
  const status = params.get('status') ?? ''
  const method = params.get('method') ?? ''
  const q = params.get('q') ?? ''
  const page = Number(params.get('page') ?? 0)
  const remote = useRemote(() => fetchCustomerPayments({ status, method, q, page, size: 10 }), `${status}-${method}-${q}-${page}`)
  const data = remote.data
  return (
    <div className="flex flex-col gap-4">
      <form className="grid gap-3 rounded-card border border-border bg-surface p-4 md:grid-cols-[1fr_220px_200px]" onSubmit={(e) => { e.preventDefault(); setParam({ q: new FormData(e.currentTarget).get('q') }) }}>
        <TextField label="Search" name="q" defaultValue={q} placeholder="Order reference" />
        <SelectField label="Payment status" value={status} onChange={(e) => setParam({ status: e.target.value })}
          options={[{ value: '', label: 'All statuses' }, ...Object.entries(PAYMENT_STATUS).filter(([k]) => k !== 'NOT_DUE').map(([value, s]) => ({ value, label: s.label }))]} />
        <SelectField label="Method" value={method} onChange={(e) => setParam({ method: e.target.value })} options={[{ value: '', label: 'All methods' }, ...CUSTOMER_METHODS]} />
      </form>
      {remote.error && <Alert tone="error">{remote.error.message}</Alert>}
      {!data ? <Spinner label="Loading payments" /> : data.content.length === 0 ? (
        <EmptyState title="No customer payments match" description="Confirmed orders appear here with the amount due and what has been verified." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[980px] text-small">
            <thead className="bg-rose-pale text-left">
              <tr>{['Order', 'Customer', 'Method', 'Amount due', 'Received', 'Refunded', 'Outstanding', 'Last payment', 'Status', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.content.map((r) => (
                <tr key={r.orderReference}>
                  <td className="px-4 py-3"><Link className="font-semibold text-rose" to={`/owner/orders/${encodeURIComponent(r.orderReference)}`}>{r.orderReference}</Link><span className="block text-caption text-muted">{r.orderType === 'CUSTOM' ? 'Custom' : 'Standard'}</span></td>
                  <td className="px-4 py-3">{r.customerName ?? '—'}</td>
                  <td className="px-4 py-3">{customerMethodLabel(r.paymentMethod)}</td>
                  <td className="px-4 py-3">{formatMoney(r.amountDue)}</td>
                  <td className="px-4 py-3">{formatMoney(r.paid)}</td>
                  <td className="px-4 py-3">{Number(r.refunded) > 0 ? formatMoney(r.refunded) : '—'}</td>
                  <td className="px-4 py-3 font-semibold">{formatMoney(r.outstanding)}</td>
                  <td className="px-4 py-3">{r.lastReceivedOn ? formatDate(r.lastReceivedOn) : '—'}</td>
                  <td className="px-4 py-3"><PaymentStatusBadge status={r.status} />{r.proofsAwaitingReview > 0 && <span className="mt-1 block text-caption text-rose">{r.proofsAwaitingReview} receipt(s) to verify</span>}</td>
                  <td className="px-4 py-3"><Link className="font-semibold text-rose" to={orderLink(r.orderReference)}>Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.totalPages > 1 && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
        </div>
      )}
    </div>
  )
}

function ReceiptQueue() {
  const remote = useRemote(() => fetchProofQueue(), 'queue')
  const rows = remote.data
  const [page, setPage] = useState(0)
  const totalPages = rows ? Math.ceil(rows.length / 10) : 0
  const pagedRows = rows?.slice(page * 10, (page + 1) * 10) ?? []
  if (remote.error) return <Alert tone="error">{remote.error.message}</Alert>
  if (!rows) return <Spinner label="Loading receipts" />
  if (rows.length === 0) return <EmptyState title="No receipts waiting" description="Bank transfer receipts submitted by customers appear here for manual verification." />
  return (
    <div>
      <div className="overflow-x-auto rounded-card border border-border bg-surface">
        <table className="w-full min-w-[900px] text-small">
        <thead className="bg-rose-pale text-left">
          <tr>{['Submitted', 'Order', 'Customer', 'Bank reference', 'Reported amount', 'Outstanding', 'Receipt', ''].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {pagedRows.map((p) => (
            <tr key={p.proofId}>
              <td className="px-4 py-3">{formatDate(p.submittedAt, { dateStyle: 'medium', timeStyle: 'short' })}<span className="block text-caption text-muted">Transferred {formatDate(p.paymentDate)}</span></td>
              <td className="px-4 py-3 font-semibold">{p.orderReference}</td>
              <td className="px-4 py-3">{p.customerName ?? '—'}</td>
              <td className="px-4 py-3">{p.transactionReference}</td>
              <td className="px-4 py-3">{formatMoney(p.amountReported)}</td>
              <td className="px-4 py-3">{formatMoney(p.outstanding)}</td>
              <td className="px-4 py-3"><PrivateFileButton url={p.fileUrl} label={p.fileName ?? 'View'} /></td>
              <td className="px-4 py-3"><Link className="font-semibold text-rose" to={orderLink(p.orderReference)}>Verify or reject</Link></td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </div>
  )
}

/** A10 Payment Management: customer payments, receipt verification, supplier and provider payments, summary. */
export default function OwnerPaymentsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'customers'
  const setParam = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries({ ...patch, page: patch.page ?? '' }).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    setParams(next)
  }
  return (
    <div>
      <p className="text-caption font-semibold uppercase text-rose">Workspace / Finance</p>
      <h1 className="mt-1 text-4xl md:text-5xl">Payment Management</h1>
      <p className="text-small text-muted">Verify bank transfer receipts, record cash on delivery and courier remittances, refunds, and supplier and service provider payments.</p>
      <Tabs className="mt-6" label="Payment sections" tabs={TABS} value={tab} onChange={(v) => setParams(new URLSearchParams({ tab: v }))} />
      <div className="mt-4" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'customers' && <CustomerPayments params={params} setParam={setParam} />}
        {tab === 'receipts' && <ReceiptQueue />}
        {tab === 'suppliers' && <PayablesTab type="SUPPLIER" />}
        {tab === 'providers' && <PayablesTab type="SERVICE_PROVIDER" />}
        {tab === 'summary' && <FinancialSummaryPanel />}
      </div>
      <div className="mt-6 rounded-card bg-cream p-5 text-small">
        <p className="font-semibold">Receipts are not payments</p>
        <p className="mt-1">A customer’s uploaded receipt only marks the order as awaiting verification. Money counts as paid after you verify it here. Card payments are not accepted.</p>
      </div>
    </div>
  )
}
