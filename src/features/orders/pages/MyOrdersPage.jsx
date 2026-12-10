import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Card, EmptyState, SelectField, Spinner, TextField } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { emptyParcelArt, emptySearchArt } from '../../../assets/illustrations/index.js'
import ProductImage from '../../catalog/components/ProductImage.jsx'
import { PaymentStatusBadge } from '../../finance'
import { fetchMyOrders } from '../api/orderApi.js'
import OrderStatusBadge from '../components/OrderStatusBadge.jsx'
import { deliveryDateText, ORDER_STATUS } from '../utils/orderFormat.js'

const TYPES = [{ value: '', label: 'All' }, { value: 'STANDARD', label: 'Standard Orders' }, { value: 'CUSTOM', label: 'Custom Requests' }]

/** C17 My Orders: the customer's standard orders and custom requests. */
export default function MyOrdersPage({ ordersPath = PATHS.ACCOUNT_ORDERS }) {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''
  const type = params.get('type') ?? ''
  const page = Number(params.get('page') ?? 0) || 0
  const [search, setSearch] = useState(q)
  const orders = useRemote(
    () => fetchMyOrders({ q: q || undefined, status: status || undefined, type: type || undefined, page, size: 10 }),
    params.toString(),
    { pollInterval: 20000 },
  )

  const setParam = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }
  const data = orders.data
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <h2 className="text-2xl">Find an order</h2>
        <form className="mt-4 grid gap-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setParam({ q: search.trim() }) }}>
          <TextField label="Search by order reference" placeholder="APG-2026-00125" value={search} onChange={(e) => setSearch(e.target.value)} />
          <SelectField label="Order status" value={status} onChange={(e) => setParam({ status: e.target.value })}
            options={[{ value: '', label: 'All statuses' }, ...Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))]} />
        </form>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Order type">
          {TYPES.map((t) => (
            <Button key={t.value} size="sm" variant={type === t.value ? 'primary' : 'secondary'} onClick={() => setParam({ type: t.value })}>{t.label}</Button>
          ))}
        </div>
      </Card>
      {orders.error && <Alert tone="error">{orders.error.message}</Alert>}
      {!data && orders.loading && <Spinner label="Loading orders" />}
      {data && data.content.length === 0 && (
        <EmptyState image={q || status || type ? emptySearchArt : emptyParcelArt} title={q || status || type ? 'No orders match your search' : 'No orders yet'}
          description="Gifts you order and requests you submit will appear here." />
      )}
      {data?.content.map((o) => (
        <Card key={o.reference}>
          <div className="flex gap-4">
            <ProductImage image={o.imageUrl ? { url: o.imageUrl } : null} alt="" className="h-16 w-16 shrink-0 rounded-input" />
            <div className="min-w-0">
              <p className="text-caption text-rose">{o.reference}</p>
              <p className="font-semibold text-ink">{o.itemSummary}</p>
              <p className="text-caption text-muted">Order date: {formatDate(o.placedAt)}</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-small md:grid-cols-4">
            <dt className="text-muted">Order status</dt><dd><OrderStatusBadge status={o.status} /></dd>
            <dt className="text-muted">Payment status</dt><dd><PaymentStatusBadge status={o.paymentStatus} /></dd>
            <dt className="text-muted">Total</dt><dd className="font-semibold">{o.total != null ? formatMoney(o.total) : 'Quote Pending'}</dd>
            <dt className="text-muted">Delivery</dt><dd>{deliveryDateText(o.deliveryDate, o.deliveryDateKind)}</dd>
          </dl>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to={`${ordersPath}/${encodeURIComponent(o.reference)}`} className="inline-flex h-10 items-center rounded-input border border-rose px-4 text-button text-rose">View Details</Link>
            {o.designApprovalRequired && <Link to="/account/designs" className="inline-flex h-10 items-center px-2 text-button text-rose">Design Approvals</Link>}
          </div>
        </Card>
      ))}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-small">
          <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
          <span>Page {page + 1} of {data.totalPages}</span>
          <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
        </div>
      )}
    </div>
  )
}
