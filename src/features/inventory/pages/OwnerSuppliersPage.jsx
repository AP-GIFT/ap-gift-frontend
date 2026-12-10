import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import OwnerHeader from '../../../components/common/OwnerHeader.jsx'
import { Alert, Button, StatusBadge } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { fetchSupplier, fetchSupplierTypes, fetchSuppliers } from '../api/inventoryApi.js'
import ProcurementTabs from '../components/ProcurementTabs.jsx'
import SupplierFormDialog from '../components/SupplierFormDialog.jsx'
import { errorMessage, money } from '../utils/inventoryFormat.js'

/** A08 Suppliers Management (49:11643): supplier directory with purchase totals and balances. */
export default function OwnerSuppliersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const type = searchParams.get('type') ?? ''
  const active = searchParams.get('active') ?? ''
  const page = Number(searchParams.get('page') ?? 0) || 0
  const [search, setSearch] = useState(q)
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const types = useRemote(fetchSupplierTypes, 'supplier-types')
  const suppliers = useRemote(() => fetchSuppliers({ q, type, active, page, size: 10 }), searchParams.toString())

  const setParam = (changes) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)))
    if (!('page' in changes)) params.delete('page')
    setSearchParams(params)
  }

  async function edit(id) {
    setError(null)
    try {
      setEditing(await fetchSupplier(id))
    } catch (e) {
      setError(e)
    }
  }

  const data = suppliers.data
  const financeNote = data?.content.some((s) => s.outstandingBalance !== null) ? null : 'Supplier balances are unavailable right now.'

  return (
    <div>
      <OwnerHeader
        eyebrow="Workspace / Procurement"
        title="Purchases and Suppliers"
        intro="Manage supplier contacts and review purchase balances."
        actions={<Button onClick={() => setEditing('new')}>Add Supplier</Button>}
      />
      <ProcurementTabs value="suppliers" />

      <form
        className="mt-6 grid gap-4 rounded-card border border-border bg-surface p-4 md:grid-cols-[2fr_1fr_1fr]"
        onSubmit={(e) => {
          e.preventDefault()
          setParam({ q: search.trim() })
        }}
      >
        <label className="flex flex-col gap-2 text-label">
          Search suppliers
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => search.trim() !== q && setParam({ q: search.trim() })}
            placeholder="Search by name, contact or phone…" className="h-11 rounded-input border border-border px-4 text-body font-normal" />
        </label>
        <label className="flex flex-col gap-2 text-label">
          Supplier type
          <select value={type} onChange={(e) => setParam({ type: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All supplier types</option>
            {(types.data ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-label">
          Status
          <select value={active} onChange={(e) => setParam({ active: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </form>

      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}
      {(error || suppliers.error) && <Alert tone="error" className="mt-4">{errorMessage(error ?? suppliers.error)}</Alert>}

      <div className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <table className={`w-full min-w-[60rem] text-left text-small ${suppliers.loading ? 'opacity-60' : ''}`}>
          <thead className="bg-rose-pale">
            <tr>
              {['Supplier Name', 'Contact Person', 'Phone Number', 'Supplier Type', 'Total Purchases', 'Outstanding Balance', 'Status', 'Actions'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium text-ink">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.content.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-semibold text-ink">{s.name}</td>
                <td className="px-4 py-3">{s.contactPerson ?? '—'}</td>
                <td className="px-4 py-3">{s.phone ?? '—'}</td>
                <td className="px-4 py-3">{s.supplierType ?? '—'}</td>
                <td className="px-4 py-3">{money(s.totalPurchases)}</td>
                <td className="px-4 py-3">{s.outstandingBalance === null ? <span className="text-muted">Unavailable</span> : money(s.outstandingBalance)}</td>
                <td className="px-4 py-3"><StatusBadge tone={s.active ? 'success' : 'neutral'}>{s.active ? 'Active' : 'Inactive'}</StatusBadge></td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    <Link to={`/owner/purchases/suppliers/${s.id}`} className="text-muted hover:text-rose">View</Link>
                    <button type="button" onClick={() => edit(s.id)} className="text-muted hover:text-rose">Edit</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data?.content.length === 0 && (
          <div className="p-10 text-center">
            <p className="font-display text-2xl">{q || type || active ? 'No suppliers match' : 'No suppliers yet'}</p>
            <p className="mt-2 text-small text-muted">Add the wholesalers and shops you buy stock from.</p>
          </div>
        )}
      </div>

      {data && (
        <div className="mt-4 flex items-center justify-between text-small text-muted">
          <span>{data.totalElements} suppliers · Page {data.page + 1} of {Math.max(1, data.totalPages)}{financeNote ? ` · ${financeNote}` : ''}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
            <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
          </div>
        </div>
      )}

      {editing && (
        <SupplierFormDialog
          supplier={editing === 'new' ? null : editing}
          types={types.data ?? []}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null)
            setNotice(`Supplier saved: ${saved.name}`)
            suppliers.reload()
            types.reload()
          }}
        />
      )}
    </div>
  )
}
