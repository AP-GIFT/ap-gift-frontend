import { useState } from 'react'
import { useSearchParams } from 'react-router'
import OwnerHeader, { StatCard } from '../../../components/common/OwnerHeader.jsx'
import StockIndicator from '../../../components/common/StockIndicator.jsx'
import { Alert, Button } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { api } from '../../../services/api.js'
import { fetchInventory, fetchInventorySummary } from '../api/inventoryApi.js'
import AdjustStockDialog from '../components/AdjustStockDialog.jsx'
import MovementHistoryDialog from '../components/MovementHistoryDialog.jsx'
import ThresholdDialog from '../components/ThresholdDialog.jsx'

const fetchCategories = () => api.get('/admin/categories').then((r) => r.data)

/** A07 Inventory Management (49:11094): quantities, reservations, low-stock warnings, adjustments and history. */
export default function OwnerInventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const categoryId = searchParams.get('categoryId') ?? ''
  const status = searchParams.get('status') ?? ''
  const page = Number(searchParams.get('page') ?? 0) || 0
  const [search, setSearch] = useState(q)
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState(null)

  const summary = useRemote(fetchInventorySummary, 'inventory-summary')
  const categories = useRemote(fetchCategories, 'categories')
  const inventory = useRemote(() => fetchInventory({ q, categoryId, status, page, size: 10 }), searchParams.toString())

  const setParam = (changes) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)))
    if (!('page' in changes)) params.delete('page')
    setSearchParams(params)
  }

  function saved(row, message) {
    setDialog(null)
    setNotice(`${message}: ${row.productName} · ${row.variantLabel}`)
    inventory.reload()
    summary.reload()
  }

  const s = summary.data
  const data = inventory.data

  return (
    <div>
      <OwnerHeader eyebrow="Workspace / Stock" title="Inventory" intro="Review quantities, reservations and low-stock warnings by product variant." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Tracked Products" value={s?.trackedProducts ?? '…'} note={s ? `Across ${s.trackedVariants} tracked variants` : ' '} />
        <StatCard label="Available Stock" value={s?.availableUnits ?? '…'} note="Units ready to sell" />
        <StatCard label="Reserved Stock" value={s?.reservedUnits ?? '…'} note="Units held for confirmed orders" />
        <StatCard label="Low-stock Products" value={s?.lowStockProducts ?? '…'} note="At or below threshold" />
        <StatCard label="Out-of-stock Products" value={s?.outOfStockProducts ?? '…'} note="No available units" />
      </div>
      {summary.error && <Alert tone="error" className="mt-4">{summary.error.message}</Alert>}

      <form
        className="mt-6 grid gap-4 rounded-card border border-border bg-surface p-4 md:grid-cols-[2fr_1fr_1fr]"
        onSubmit={(e) => {
          e.preventDefault()
          setParam({ q: search.trim() })
        }}
      >
        <label className="flex flex-col gap-2 text-label">
          Search inventory
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => search.trim() !== q && setParam({ q: search.trim() })}
            placeholder="Search by product, variant or SKU…" className="h-11 rounded-input border border-border px-4 text-body font-normal" />
        </label>
        <label className="flex flex-col gap-2 text-label">
          Category
          <select value={categoryId} onChange={(e) => setParam({ categoryId: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All categories</option>
            {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-label">
          Stock status
          <select value={status} onChange={(e) => setParam({ status: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All stock statuses</option>
            <option value="IN_STOCK">In stock</option>
            <option value="LOW_STOCK">Low stock</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
            <option value="NOT_TRACKED">Not tracked</option>
          </select>
        </label>
      </form>

      {notice && <Alert tone="success" className="mt-4">{notice}</Alert>}
      {inventory.error && <Alert tone="error" className="mt-4" action={<Button size="sm" variant="secondary" onClick={inventory.reload}>Try again</Button>}>{inventory.error.message}</Alert>}

      <div className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <table className={`w-full min-w-[64rem] text-left text-small ${inventory.loading ? 'opacity-60' : ''}`}>
          <thead className="bg-rose-pale">
            <tr>
              {['Product Name', 'Product Variant', 'On-hand Qty', 'Reserved Qty', 'Available Qty', 'Low-stock Threshold', 'Stock Status', 'Actions'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium text-ink">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.content.map((row) => (
              <tr key={row.variantId}>
                <td className="px-4 py-3">
                  <span className="font-medium text-ink">{row.productName}</span>
                  {!row.sellable && <span className="block text-caption text-muted">Not on sale</span>}
                </td>
                <td className="px-4 py-3">{row.variantLabel}<span className="block text-caption text-muted">{row.sku}</span></td>
                <td className="px-4 py-3">{row.onHandQuantity}</td>
                <td className="px-4 py-3">{row.reservedQuantity}</td>
                <td className="px-4 py-3 font-semibold">{row.availableQuantity}</td>
                <td className="px-4 py-3">{row.lowStockThreshold}</td>
                <td className="px-4 py-3"><StockIndicator status={row.stockStatus} fullyReserved={row.fullyReserved} /></td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    <button type="button" disabled={!row.tracked} onClick={() => setDialog({ type: 'adjust', row })} className="text-muted hover:text-rose disabled:opacity-40">Adjust Stock</button>
                    <button type="button" onClick={() => setDialog({ type: 'history', row })} className="text-muted hover:text-rose">View History</button>
                    <button type="button" onClick={() => setDialog({ type: 'threshold', row })} className="text-muted hover:text-rose">Edit Threshold</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data?.content.length === 0 && (
          <div className="p-10 text-center">
            <p className="font-display text-2xl">{q || categoryId || status ? 'No variants match' : 'No stocked products yet'}</p>
            <p className="mt-2 text-small text-muted">Stocked products from the catalog appear here. Made-to-order products are not tracked.</p>
          </div>
        )}
      </div>

      {data && (
        <div className="mt-4 flex items-center justify-between text-small text-muted">
          <span>{data.totalElements} variants · Page {data.page + 1} of {Math.max(1, data.totalPages)}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
            <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
          </div>
        </div>
      )}

      <div className="mt-8 rounded-card border border-gold/30 bg-cream p-5 text-small">
        <p className="font-semibold text-ink">Available Stock = On-hand Stock − Reserved Stock</p>
        <p className="mt-2 text-muted">Confirmed orders reserve units; custom requests don’t reserve stock before confirmation. Cancelling releases applicable reservations. Fulfilment removes on-hand units and clears the reservation.</p>
        <p className="mt-2 text-muted">Only accepted purchase receipts add stock. Damage, loss and internal usage are logged adjustments. Available stock cannot be negative. Request-only services such as outsourced cakes are not tracked.</p>
      </div>

      {dialog?.type === 'adjust' && <AdjustStockDialog row={dialog.row} onClose={() => setDialog(null)} onSaved={(row) => saved(row, 'Stock adjusted')} />}
      {dialog?.type === 'threshold' && <ThresholdDialog row={dialog.row} onClose={() => setDialog(null)} onSaved={(row) => saved(row, 'Threshold saved')} />}
      {dialog?.type === 'history' && <MovementHistoryDialog row={dialog.row} onClose={() => setDialog(null)} />}
    </div>
  )
}
