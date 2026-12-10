import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Dialog, StatusBadge } from '../../../components/ui'
import { changeProductStatus, fetchAdminCategories, fetchAdminProducts, fetchCatalogSummary } from '../api/catalogApi.js'
import ProductImage from '../components/ProductImage.jsx'
import { useRemote } from '../hooks/useRemote.js'
import { AVAILABILITY, PRODUCT_STATUS, priceLabel } from '../utils/catalogFormat.js'
import OwnerHeader, { StatCard } from './OwnerHeader.jsx'

function stockText(row) {
  if (row.pricingMode === 'QUOTATION_REQUIRED' && row.fulfilmentType === 'MADE_TO_ORDER') return 'Request only'
  if (row.fulfilmentType === 'MADE_TO_ORDER') return 'Made to order'
  if (row.stock.quantity !== null && row.stock.quantity !== undefined) return String(row.stock.quantity)
  if (row.stock.status === 'UNKNOWN') return 'Unavailable'
  return AVAILABILITY[row.stock.status]?.label ?? '-'
}

/** A06 Products and Categories (49:10723): owner product table with filters and activation. */
export default function OwnerProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const categoryId = searchParams.get('categoryId') ?? ''
  const status = searchParams.get('status') ?? ''
  const pricingMode = searchParams.get('pricingMode') ?? ''
  const page = Number(searchParams.get('page') ?? 0) || 0
  const [search, setSearch] = useState(q)
  const [action, setAction] = useState({ busyId: null, error: null })
  const [deleteTarget, setDeleteTarget] = useState(null)

  const summary = useRemote(fetchCatalogSummary, 'summary')
  const categories = useRemote(fetchAdminCategories, 'admin-categories')
  const products = useRemote(
    () => fetchAdminProducts({ q, categoryId, status: status === 'ALL' ? ['ACTIVE', 'INACTIVE', 'ARCHIVED'] : status, pricingMode, page, size: 20 }),
    searchParams.toString(),
  )

  const setParam = (changes) => {
    const params = new URLSearchParams(searchParams)
    Object.entries(changes).forEach(([k, v]) => (v ? params.set(k, v) : params.delete(k)))
    if (!('page' in changes)) params.delete('page')
    setSearchParams(params)
  }

  async function toggle(row) {
    setAction({ busyId: row.id, error: null })
    try {
      await changeProductStatus(row.id, row.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')
      setAction({ busyId: null, error: null })
      products.reload()
      summary.reload()
    } catch (error) {
      setAction({ busyId: null, error })
    }
  }

  async function archiveProduct() {
    if (!deleteTarget) return
    setAction({ busyId: deleteTarget.id, error: null })
    try {
      await changeProductStatus(deleteTarget.id, 'ARCHIVED')
      setDeleteTarget(null)
      setAction({ busyId: null, error: null })
      products.reload()
      summary.reload()
    } catch (error) {
      setAction({ busyId: null, error })
    }
  }

  const s = summary.data
  const data = products.data

  return (
    <div>
      <OwnerHeader
        eyebrow="Workspace / Catalog"
        title="Products and Categories"
        intro="Manage the catalog your customers see."
        actions={
          <>
            <Link to="/owner/products/categories" className="inline-flex h-11 items-center rounded-input border border-rose bg-surface px-5 text-button text-rose hover:bg-rose-pale">Manage Categories</Link>
            <Link to="/owner/products/new" className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white hover:bg-rose/90">Add Product</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total Products" value={s?.totalProducts ?? '…'} note="Active and inactive records" />
        <StatCard label="Active Products" value={s?.activeProducts ?? '…'} note="Visible on the website" />
        <StatCard label="Out-of-stock Products" value={s?.outOfStockProducts} note="Tracked products only"
          unavailable={s && !s.stockDataAvailable ? 'Stock figures are unavailable right now' : null} />
        <StatCard label="Customizable Products" value={s ? `${s.personalisableProducts} · ${s.quotationRequiredProducts}` : '…'} note="Personalisable · quote-required" />
      </div>

      <form
        className="mt-6 grid gap-4 rounded-card border border-border bg-surface p-4 md:grid-cols-[2fr_1fr_1fr_1fr]"
        onSubmit={(e) => {
          e.preventDefault()
          setParam({ q: search.trim() })
        }}
      >
        <label className="flex flex-col gap-2 text-label">
          Search products
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} onBlur={() => search.trim() !== q && setParam({ q: search.trim() })}
            placeholder="Search by name or category…" className="h-11 rounded-input border border-border px-4 text-body font-normal" />
        </label>
        <label className="flex flex-col gap-2 text-label">
          Category
          <select value={categoryId} onChange={(e) => setParam({ categoryId: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All categories</option>
            {(categories.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-label">
          Product type
          <select value={pricingMode} onChange={(e) => setParam({ pricingMode: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">All types</option>
            <option value="FIXED_PRICE">Fixed price</option>
            <option value="QUOTATION_REQUIRED">Quote required</option>
          </select>
        </label>
        <label className="flex flex-col gap-2 text-label">
          Active status
          <select value={status} onChange={(e) => setParam({ status: e.target.value })} className="h-11 rounded-input border border-border bg-surface px-3 font-normal">
            <option value="">Active and inactive</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ARCHIVED">Archived</option>
            <option value="ALL">All statuses</option>
          </select>
        </label>
      </form>

      {action.error && <Alert tone="error" className="mt-4" title="Product action not completed">{action.error.message}</Alert>}
      {products.error && <Alert tone="error" className="mt-4" action={<Button size="sm" variant="secondary" onClick={products.reload}>Try again</Button>}>{products.error.message}</Alert>}

      <div className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <table className={`w-full min-w-[60rem] text-left text-small ${products.loading ? 'opacity-60' : ''}`}>
          <thead className="bg-rose-pale">
            <tr>
              {['Image', 'Product Name', 'Product Category', 'Selling Price', 'Available Stock', 'Product Type', 'Status', 'Actions'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-medium text-ink">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data?.content.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3"><ProductImage image={row.image} alt={row.name} className="size-10 rounded-md" /></td>
                <td className="px-4 py-3">
                  <span className="font-medium text-ink">{row.name}</span>
                  <span className="block text-caption text-muted">{row.variantSummary}</span>
                </td>
                <td className="px-4 py-3">{row.category.name}</td>
                <td className="px-4 py-3">{priceLabel(row)}</td>
                <td className="px-4 py-3">{stockText(row)}</td>
                <td className="px-4 py-3">
                  {row.personalisable || row.pricingMode === 'QUOTATION_REQUIRED' ? 'Customized' : 'Standard'}
                  {row.pricingMode === 'QUOTATION_REQUIRED' && <span className="block text-caption text-muted">Quote required</span>}
                </td>
                <td className="px-4 py-3"><StatusBadge tone={PRODUCT_STATUS[row.status].tone}>{PRODUCT_STATUS[row.status].label}</StatusBadge></td>
                <td className="px-4 py-3">
                  <div className="flex gap-3">
                    {row.status === 'ACTIVE' && <a href={`/products/${row.slug}`} target="_blank" rel="noreferrer" className="text-muted hover:text-rose">View</a>}
                    <Link to={`/owner/products/${row.id}`} className="text-muted hover:text-rose">Edit</Link>
                    {row.status !== 'ARCHIVED' && (
                      <button type="button" disabled={action.busyId === row.id} onClick={() => toggle(row)} className="text-muted hover:text-rose disabled:opacity-50">
                        {row.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                    {row.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        disabled={action.busyId === row.id}
                        onClick={() => setDeleteTarget(row)}
                        className="inline-flex size-5 items-center justify-center text-muted hover:text-danger disabled:opacity-50"
                        aria-label={`Delete ${row.name}`}
                        title="Delete product"
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4">
                          <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v6m4-6v6" />
                        </svg>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data?.content.length === 0 && (
          <div className="p-10 text-center">
            <p className="font-display text-2xl">{q || categoryId || status || pricingMode ? 'No products match' : 'No products yet'}</p>
            <p className="mt-2 text-small text-muted">Add your first product to start selling on the website.</p>
          </div>
        )}
      </div>

      {data && (
        <div className="mt-4 flex items-center justify-between text-small text-muted">
          <span>{data.totalElements} products · Page {data.page + 1} of {Math.max(1, data.totalPages)}</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
            <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
          </div>
        </div>
      )}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => !action.busyId && setDeleteTarget(null)}
        title="Delete product?"
      >
        <p className="text-small text-muted">
          Delete “{deleteTarget?.name}” from the storefront? It will be archived to preserve order and stock history.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={Boolean(action.busyId)}>Cancel</Button>
          <Button variant="danger" loading={Boolean(action.busyId)} onClick={archiveProduct}>Delete product</Button>
        </div>
      </Dialog>
    </div>
  )
}
