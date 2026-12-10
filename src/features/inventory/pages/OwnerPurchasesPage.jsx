import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import OwnerHeader, { StatCard } from '../../../components/common/OwnerHeader.jsx'
import { Alert, Button, StatusBadge } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate } from '../../../utils/format.js'
import { fetchPurchaseSummary, fetchPurchases, fetchSuppliers } from '../api/inventoryApi.js'
import ProcurementTabs from '../components/ProcurementTabs.jsx'
import { RECEIVING_STATUS, money, paymentLabel } from '../utils/inventoryFormat.js'

const fetchSupplierOptions = () => fetchSuppliers({ size: 100 })

/** A08 Purchases Management (49:11389): purchase table, filters and summary. */
export default function OwnerPurchasesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const supplierId = searchParams.get('supplierId') ?? ''
  const status = searchParams.get('status') ?? ''
  const from = searchParams.get('from') ?? ''
  const page = Number(searchParams.get('page') ?? 0) || 0
  const [search, setSearch] = useState(q)

  const summary = useRemote(fetchPurchaseSummary, 'purchase-summary')
  const suppliers = useRemote(fetchSupplierOptions, 'supplier-options')
  const purchases = useRemote(() => fetchPurchases({ q, supplierId, status, from, page, size: 20 }), searchParams.toString())

  const setParam = (changes) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)))
    if (!('page' in changes)) params.delete('page')
    setSearchParams(params)
  }

  const s = summary.data
  const data = purchases.data

  return (
    <div>
      <OwnerHeader
        eyebrow="Workspace / Procurement"
        title="Purchases and Suppliers"
        intro="Record supplier purchases and receive accepted stock separately."
        actions={<Link to="/owner/purchases/new" className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white hover:bg-rose/90">Record Purchase</Link>}
      />
      <ProcurementTabs value="purchases" />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Purchases" value={s?.totalPurchases ?? '…'} note="Includes cancelled records" />
        <StatCard label="Purchase Value" value={s ? money(s.purchaseValue) : '…'} note="Excludes cancelled purchases" />
        <StatCard label="Pending Stock Receipts" value={s?.pendingReceipts ?? '…'} note="Pending or partially received" />
        <StatCard label="Outstanding Supplier Payments" value={s ? money(s.outstandingSupplierPayments) : '…'} note="Separate from receiving"
          unavailable={s && !s.financeConnected ? 'Payment figures are unavailable right now' : null} />
      </div>

      <form
        className="mt-6 grid gap-4 rounded-card border border-border bg-surface p-4 md:grid-cols-[2fr_1fr_1fr_1fr]"
        onSubmit={(e) => {
          e.preventDefault()
          setParam({ q: search.trim() })
        }}
      >
        <label className="flex flex-col gap-2 text-label">
          Search purchases
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => search.trim() !== q && setParam({ q: search.trim() })}
            placeholder="Search by reference, supplier or invoice…" className="h-11 rounded-input border border-border px-4 text-body font-normal" />
        </label>
        <label className="flex flex-col gap-2 text-label">
          Supplier
          <select value={supplierId} onChange={(e) => setParam({ supplierId: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All suppliers</option>
            {(suppliers.data?.content ?? []).map((sup) => <option key={sup.id} value={sup.id}>{sup.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-label">
          Purchased from
          <input type="date" value={from} onChange={(e) => setParam({ from: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal" />
        </label>
        <label className="flex flex-col gap-2 text-label">
          Receiving status
          <select value={status} onChange={(e) => setParam({ status: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All receiving statuses</option>
            {Object.entries(RECEIVING_STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </form>

      {purchases.error && <Alert tone="error" className="mt-4" action={<Button size="sm" variant="secondary" onClick={purchases.reload}>Try again</Button>}>{purchases.error.message}</Alert>}

      <div className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <table className={`w-full min-w-[60rem] text-left text-small ${purchases.loading ? 'opacity-60' : ''}`}>
          <thead className="bg-rose-pale">
            <tr>
              {['Purchase Reference', 'Supplier Name', 'Purchase Date', 'Number of Items', 'Total Cost', 'Receiving Status', 'Payment Status', 'Actions'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium text-ink">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.content.map((p) => {
              const rs = RECEIVING_STATUS[p.receivingStatus]
              const open = p.receivingStatus === 'PENDING_RECEIPT' || p.receivingStatus === 'PARTIALLY_RECEIVED'
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-ink">{p.reference}</td>
                  <td className="px-4 py-3">{p.supplierName}</td>
                  <td className="px-4 py-3">{formatDate(p.purchaseDate)}</td>
                  <td className="px-4 py-3">{p.orderedUnits} units<span className="block text-caption text-muted">{p.itemCount} line(s)</span></td>
                  <td className="px-4 py-3">{p.receivingStatus === 'CANCELLED' ? '—' : money(p.totalCost)}</td>
                  <td className="px-4 py-3"><StatusBadge tone={rs.tone}>{rs.label}</StatusBadge></td>
                  <td className="px-4 py-3"><StatusBadge tone="neutral">{p.receivingStatus === 'CANCELLED' && !p.payment ? 'Not applicable' : paymentLabel(p.payment)}</StatusBadge></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <Link to={`/owner/purchases/${p.id}`} className="text-muted hover:text-rose">View</Link>
                      {open && <Link to={`/owner/purchases/${p.id}/edit`} className="text-muted hover:text-rose">Edit</Link>}
                      {open && <Link to={`/owner/purchases/${p.id}#receive`} className="text-muted hover:text-rose">Record Received Stock</Link>}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {data?.content.length === 0 && (
          <div className="p-10 text-center">
            <p className="font-display text-2xl">{q || supplierId || status || from ? 'No purchases match' : 'No purchases yet'}</p>
            <p className="mt-2 text-small text-muted">Record a supplier purchase, then receive the accepted stock when it arrives.</p>
          </div>
        )}
      </div>

      {data && (
        <div className="mt-4 flex items-center justify-between text-small text-muted">
          <span>{data.totalElements} purchases · Page {data.page + 1} of {Math.max(1, data.totalPages)}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
            <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
          </div>
        </div>
      )}

      <div className="mt-8 rounded-card border border-gold/30 bg-cream p-5 text-small">
        <p className="font-semibold text-ink">A saved purchase does not change inventory.</p>
        <p className="mt-2 text-muted">Only accepted units increase on-hand stock. Damaged or missing units stay out of inventory, and supplier payment status does not change when stock is received.</p>
      </div>
    </div>
  )
}
