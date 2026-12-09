import { useState } from 'react'
import { Link, useParams } from 'react-router'
import OwnerHeader from '../../../components/common/OwnerHeader.jsx'
import { Alert, Button, Spinner, StatusBadge } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate } from '../../../utils/format.js'
import { fetchPurchases, fetchSupplier, fetchSupplierTypes } from '../api/inventoryApi.js'
import SupplierFormDialog from '../components/SupplierFormDialog.jsx'
import { RECEIVING_STATUS, money, paymentLabel } from '../utils/inventoryFormat.js'

/** Supplier details and purchase history. */
export default function SupplierDetailPage() {
  const { id } = useParams()
  const [page, setPage] = useState(0)
  const [editing, setEditing] = useState(false)
  const supplier = useRemote(() => fetchSupplier(id), `supplier-${id}`)
  const types = useRemote(fetchSupplierTypes, 'supplier-types')
  const history = useRemote(() => fetchPurchases({ supplierId: id, page, size: 10 }), `supplier-${id}-purchases-${page}`)

  if (supplier.error) return <Alert tone="error">{supplier.error.message}</Alert>
  const s = supplier.data
  if (!s) return <Spinner className="mt-10" />
  const h = history.data

  return (
    <div>
      <OwnerHeader
        eyebrow="Workspace / Procurement / Suppliers"
        title={s.name}
        intro={[s.supplierType, s.contactPerson, s.phone, s.email].filter(Boolean).join(' · ') || 'No contact details yet'}
        actions={
          <>
            <Link to="/owner/purchases/suppliers" className="inline-flex h-11 items-center rounded-input px-5 text-button hover:bg-rose-pale">Back to suppliers</Link>
            <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
            {s.active && <Link to="/owner/purchases/new" className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white hover:bg-rose/90">Record Purchase</Link>}
          </>
        }
      />
      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Status</p><StatusBadge className="mt-3" tone={s.active ? 'success' : 'neutral'}>{s.active ? 'Active' : 'Inactive'}</StatusBadge></div>
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Total purchases</p><p className="mt-3 font-display text-2xl">{money(s.totalPurchases)}</p><p className="text-caption text-muted">{s.purchaseCount} purchase(s), cancelled excluded</p></div>
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Last purchase</p><p className="mt-3 text-small">{s.lastPurchaseDate ? formatDate(s.lastPurchaseDate) : '—'}</p></div>
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Outstanding balance</p>
          {s.financeConnected ? <p className="mt-3 font-display text-2xl">{money(s.outstandingBalance)}</p> : <p className="mt-3 text-small text-muted">Not connected yet (Module 7)</p>}
        </div>
      </div>
      {(s.address || s.notes) && <p className="mt-4 text-small text-muted">{[s.address, s.notes].filter(Boolean).join(' · ')}</p>}

      <section className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <h2 className="px-4 pt-4 text-2xl">Purchase history</h2>
        <table className="mt-3 w-full min-w-[48rem] text-left text-small">
          <thead className="bg-rose-pale">
            <tr>{['Reference', 'Date', 'Units', 'Total cost', 'Receiving', 'Payment'].map((t) => <th key={t} scope="col" className="px-4 py-3 font-medium">{t}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {h?.content.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3"><Link to={`/owner/purchases/${p.id}`} className="font-semibold hover:text-rose">{p.reference}</Link></td>
                <td className="px-4 py-3">{formatDate(p.purchaseDate)}</td>
                <td className="px-4 py-3">{p.orderedUnits}</td>
                <td className="px-4 py-3">{money(p.totalCost)}</td>
                <td className="px-4 py-3"><StatusBadge tone={RECEIVING_STATUS[p.receivingStatus].tone}>{RECEIVING_STATUS[p.receivingStatus].label}</StatusBadge></td>
                <td className="px-4 py-3 text-muted">{paymentLabel(p.payment)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {h?.content.length === 0 && <p className="p-6 text-center text-small text-muted">No purchases from this supplier yet.</p>}
        {h && h.totalPages > 1 && (
          <div className="flex justify-end gap-2 p-3">
            <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="ghost" size="sm" disabled={page + 1 >= h.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </section>

      {editing && (
        <SupplierFormDialog supplier={s} types={types.data ?? []} onClose={() => setEditing(false)}
          onSaved={() => { setEditing(false); supplier.reload() }} />
      )}
    </div>
  )
}
