import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import OwnerHeader from '../../../components/common/OwnerHeader.jsx'
import { Alert, Button, SelectField, Spinner, TextArea, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { createPurchase, fetchInventory, fetchPurchase, fetchSuppliers, updatePurchase } from '../api/inventoryApi.js'
import { errorMessage, money } from '../utils/inventoryFormat.js'
import { fromCents, toCents } from '../utils/money.js'

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())
const fetchActiveSuppliers = () => fetchSuppliers({ active: true, size: 100 })

/** Record or edit a supplier purchase with multiple items (A08 "Record Purchase"). Saving never changes stock. */
export default function PurchaseEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const editing = Boolean(id)
  const suppliers = useRemote(fetchActiveSuppliers, 'active-suppliers')
  const existing = useRemote(() => (editing ? fetchPurchase(id) : Promise.resolve(null)), `purchase-${id ?? 'new'}`)
  const [form, setForm] = useState(null)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState(null)
  const [state, setState] = useState({ busy: false, error: null })

  useEffect(() => {
    if (form) return
    if (editing && !existing.data) return
    const p = existing.data
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initialise the form once the purchase has loaded
    setForm(p ? {
      supplierId: String(p.supplierId), purchaseDate: p.purchaseDate, expectedDate: p.expectedDate ?? '',
      supplierInvoiceNo: p.supplierInvoiceNo ?? '', notes: p.notes ?? '', version: p.version, supplierName: p.supplierName,
      items: p.items.map((i) => ({ variantId: i.variantId, label: `${i.productName} · ${i.variantLabel ?? ''}`, sku: i.sku,
        quantity: String(i.orderedQuantity), unitCost: i.unitCost, processed: i.acceptedQuantity + i.damagedQuantity + i.missingQuantity,
        costLocked: i.acceptedQuantity > 0 })),
    } : { supplierId: '', purchaseDate: today(), expectedDate: '', supplierInvoiceNo: '', notes: '', items: [] })
  }, [editing, existing.data, form])

  async function findVariants(e) {
    e.preventDefault()
    try {
      const page = await fetchInventory({ q: search.trim(), size: 10 })
      setResults(page.content)
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  if (existing.error) return <Alert tone="error">{existing.error.message}</Alert>
  if (!form) return <Spinner className="mt-10" />

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const setItem = (index, key, value) =>
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, [key]: value } : item)) }))
  const addVariant = (row) =>
    setForm((f) => (f.items.some((i) => i.variantId === row.variantId) ? f : {
      ...f, items: [...f.items, { variantId: row.variantId, label: `${row.productName} · ${row.variantLabel}`, sku: row.sku, quantity: '1', unitCost: '', processed: 0, costLocked: false }],
    }))

  const lines = form.items.map((i) => {
    const qty = Number(i.quantity)
    const cents = toCents(i.unitCost)
    const validQty = Number.isInteger(qty) && qty >= Math.max(1, i.processed)
    return { ...i, qty, cents, valid: validQty && cents !== null, total: validQty && cents !== null ? qty * cents : null }
  })
  const totalCents = lines.every((l) => l.total !== null) ? lines.reduce((sum, l) => sum + l.total, 0) : null
  const supplierOptions = [{ value: '', label: 'Choose a supplier' },
    ...(suppliers.data?.content ?? []).map((s) => ({ value: String(s.id), label: s.name }))]
  if (editing && form.supplierId && !supplierOptions.some((o) => o.value === form.supplierId)) {
    supplierOptions.push({ value: form.supplierId, label: `${form.supplierName} (inactive)` })
  }
  const canSave = form.supplierId && form.purchaseDate && lines.length > 0 && lines.every((l) => l.valid)

  async function submit(e) {
    e.preventDefault()
    if (!canSave) return
    setState({ busy: true, error: null })
    const body = {
      supplierId: Number(form.supplierId), purchaseDate: form.purchaseDate, expectedDate: form.expectedDate || null,
      supplierInvoiceNo: form.supplierInvoiceNo.trim() || null, notes: form.notes.trim() || null, version: form.version,
      items: lines.map((l) => ({ variantId: l.variantId, quantity: l.qty, unitCost: fromCents(l.cents) })),
    }
    try {
      const saved = editing ? await updatePurchase(id, body) : await createPurchase(body)
      navigate(`/owner/purchases/${saved.id}`, { state: { notice: editing ? 'Purchase updated.' : `Purchase ${saved.reference} recorded. Stock does not change until you receive it.` } })
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  return (
    <div>
      <OwnerHeader eyebrow="Workspace / Procurement" title={editing ? `Edit ${existing.data.reference}` : 'Record Purchase'}
        intro="A saved purchase does not change inventory. Receive stock separately when it arrives." />
      <form onSubmit={submit} className="grid gap-6">
        <section className="grid gap-4 rounded-card border border-border bg-surface p-5 md:grid-cols-2">
          <SelectField label="Supplier" required value={form.supplierId} onChange={set('supplierId')} options={supplierOptions} />
          <TextField label="Supplier invoice number" maxLength={60} value={form.supplierInvoiceNo} onChange={set('supplierInvoiceNo')} />
          <TextField label="Purchase date" type="date" required max={today()} value={form.purchaseDate} onChange={set('purchaseDate')} />
          <TextField label="Expected delivery date" type="date" min={form.purchaseDate} value={form.expectedDate} onChange={set('expectedDate')} />
          <TextArea label="Notes" className="md:col-span-2" rows={2} maxLength={1000} value={form.notes} onChange={set('notes')} />
          {suppliers.data?.content.length === 0 && (
            <p className="text-small text-muted md:col-span-2">No active suppliers yet. <Link className="text-rose underline" to="/owner/purchases/suppliers">Add a supplier</Link> first.</p>
          )}
        </section>

        <section className="rounded-card border border-border bg-surface p-5">
          <h2 className="text-2xl">Items</h2>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <TextField label="Find a stocked product variant" className="min-w-[16rem] flex-1" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Product name, variant or SKU" onKeyDown={(e) => e.key === 'Enter' && findVariants(e)} />
            <Button variant="secondary" onClick={findVariants}>Search</Button>
          </div>
          {results && (
            <ul className="mt-3 divide-y divide-border rounded-input border border-border">
              {results.length === 0 && <li className="p-3 text-small text-muted">No stocked variants found.</li>}
              {results.map((r) => (
                <li key={r.variantId} className="flex items-center justify-between gap-3 p-3 text-small">
                  <span>{r.productName} · {r.variantLabel} <span className="text-muted">({r.sku}, on hand {r.onHandQuantity})</span></span>
                  <Button size="sm" variant="ghost" disabled={form.items.some((i) => i.variantId === r.variantId)} onClick={() => addVariant(r)}>Add</Button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-left text-small">
              <thead className="bg-rose-pale">
                <tr>{['Product variant', 'Quantity', 'Unit cost (LKR)', 'Line total', ''].map((h) => <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lines.map((l, index) => (
                  <tr key={l.variantId}>
                    <td className="px-3 py-2">{l.label}<span className="block text-caption text-muted">{l.sku}{l.processed > 0 ? ` · ${l.processed} already processed` : ''}</span></td>
                    <td className="px-3 py-2">
                      <input aria-label={`Quantity for ${l.label}`} type="number" min={Math.max(1, l.processed)} step="1" required value={l.quantity}
                        onChange={(e) => setItem(index, 'quantity', e.target.value)} className="h-10 w-24 rounded-input border border-border px-3" />
                    </td>
                    <td className="px-3 py-2">
                      <input aria-label={`Unit cost for ${l.label}`} inputMode="decimal" required disabled={l.costLocked} value={l.unitCost}
                        onChange={(e) => setItem(index, 'unitCost', e.target.value)} placeholder="0.00"
                        className={`h-10 w-32 rounded-input border px-3 ${l.unitCost !== '' && l.cents === null ? 'border-danger' : 'border-border'}`} />
                    </td>
                    <td className="px-3 py-2">{l.total === null ? '—' : money(fromCents(l.total))}</td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" disabled={l.processed > 0} onClick={() => setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== index) }))}
                        className="text-muted hover:text-danger disabled:opacity-40">Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {lines.length === 0 && <p className="p-6 text-center text-small text-muted">Search for a product variant and add it to the purchase.</p>}
          </div>
          <p className="mt-4 text-right text-label">Total cost: {totalCents === null ? '—' : money(fromCents(totalCents))}</p>
        </section>

        {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
        <div className="flex justify-end gap-3">
          <Link to={editing ? `/owner/purchases/${id}` : '/owner/purchases'} className="inline-flex h-11 items-center rounded-input px-5 text-button hover:bg-rose-pale">Cancel</Link>
          <Button type="submit" loading={state.busy} disabled={!canSave}>{editing ? 'Save Changes' : 'Save Purchase'}</Button>
        </div>
      </form>
    </div>
  )
}
