import { useState } from 'react'
import { Alert, Button, Dialog, TextField } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { fetchAdminProduct, fetchAdminProducts } from '../../catalog/api/catalogApi.js'

const variantLabel = (v) => [v.size, v.color].filter(Boolean).join(' · ')

/**
 * Picks a catalog variant for a proposed substitution or an added sourcing item (Module 2 owner product API),
 * or (when allowManual) a manually sourced item that is not in the catalog.
 */
export default function ProductPickerDialog({ open, title, allowManual, onClose, onPick }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState(null)
  const [product, setProduct] = useState(null)
  const [manual, setManual] = useState({ title: '', price: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function search(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setProduct(null)
    try {
      const page = await fetchAdminProducts({ q: q.trim() || undefined, status: 'ACTIVE', size: 10 })
      setResults(page.content)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function choose(id) {
    setBusy(true)
    try {
      setProduct(await fetchAdminProduct(id))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function pick(v) {
    const label = variantLabel(v)
    onPick({ variantId: v.id, title: label ? `${product.name} · ${label}` : product.name, unitPrice: v.price ?? '' })
    setProduct(null)
    setResults(null)
  }

  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <form onSubmit={search} className="flex items-end gap-2">
        <TextField label="Search products" value={q} onChange={(e) => setQ(e.target.value)} className="flex-1" placeholder="Name or SKU" />
        <Button type="submit" variant="secondary" loading={busy && !product}>Search</Button>
      </form>
      {error && <Alert tone="error" className="mt-3">{error}</Alert>}
      {results && !product && (
        <ul className="mt-3 max-h-64 overflow-y-auto divide-y divide-border text-small">
          {results.length === 0 && <li className="py-2 text-muted">No active products match.</li>}
          {results.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-2">
              <span>{p.name}<span className="block text-caption text-muted">{p.variantSummary}</span></span>
              <Button size="sm" variant="ghost" onClick={() => choose(p.id)}>Choose</Button>
            </li>
          ))}
        </ul>
      )}
      {product && (
        <div className="mt-3">
          <p className="text-label">{product.name}: choose an option</p>
          <ul className="mt-2 divide-y divide-border text-small">
            {product.variants.filter((v) => v.active).map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 py-2">
                <span>{variantLabel(v) || 'Standard'} · {v.price != null ? formatMoney(v.price) : 'price on quotation'}
                  {v.stock?.quantity != null && <span className="block text-caption text-muted">{v.stock.quantity} in stock</span>}
                </span>
                <Button size="sm" onClick={() => pick(v)}>Use</Button>
              </li>
            ))}
          </ul>
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setProduct(null)}>Back to results</Button>
        </div>
      )}
      {allowManual && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-label">Or add an item sourced outside the catalog</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_140px_auto] sm:items-end">
            <TextField label="Item name" value={manual.title} maxLength={200} onChange={(e) => setManual({ ...manual, title: e.target.value })} />
            <TextField label="Unit price (LKR)" type="number" min="0" step="0.01" value={manual.price} onChange={(e) => setManual({ ...manual, price: e.target.value })} />
            <Button variant="secondary" disabled={!manual.title.trim() || manual.price === ''}
              onClick={() => { onPick({ variantId: null, title: manual.title.trim(), unitPrice: manual.price }); setManual({ title: '', price: '' }) }}>
              Add
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  )
}
