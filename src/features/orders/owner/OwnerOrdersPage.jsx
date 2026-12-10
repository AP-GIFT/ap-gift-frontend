import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, SelectField, Spinner, Tabs, TextField } from '../../../components/ui'
import OwnerHeader from '../../../components/common/OwnerHeader.jsx'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { PAYMENT_STATUS, PaymentStatusBadge } from '../../finance'
import { fetchOwnerOrders } from '../api/orderApi.js'
import OrderStatusBadge from '../components/OrderStatusBadge.jsx'
import { ORDER_STATUS, ORDER_TYPE_LABEL, OWNER_TABS, PAYMENT_METHOD_LABEL } from '../utils/orderFormat.js'

/** A03 Order Management (43:36724): standard orders and custom requests with filters and paging. */
export default function OwnerOrdersPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'all'
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''
  const paymentStatus = params.get('paymentStatus') ?? ''
  const deliveryDate = params.get('deliveryDate') ?? ''
  const page = Number(params.get('page') ?? 0) || 0
  const [search, setSearch] = useState(q)
  const tabParams = OWNER_TABS.find((t) => t.value === tab)?.params ?? {}
  const orders = useRemote(() => fetchOwnerOrders({
    ...tabParams,
    ...(status ? { status } : {}),
    q: q || undefined,
    paymentStatus: paymentStatus || undefined,
    deliveryDate: deliveryDate || undefined,
    page,
    size: 10,
  }), params.toString())

  const setParam = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }
  const data = orders.data
  return (
    <div>
      <OwnerHeader eyebrow="Workspace / Orders" title="Order management" intro="Review standard orders and personalized requests in one place." />
      <section className="rounded-card bg-surface p-5">
        <Tabs label="Order views" tabs={OWNER_TABS.map(({ value, label }) => ({ value, label }))} value={tab}
          onChange={(value) => setParam({ tab: value === 'all' ? '' : value, status: '' })} />
        <form className="mt-4 grid gap-4 md:grid-cols-[2fr_1fr_1fr_1fr_auto] md:items-end" onSubmit={(e) => { e.preventDefault(); setParam({ q: search.trim() }) }}>
          <TextField label="Search by order reference or customer" placeholder="Search orders..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <SelectField label="Order status" value={status} onChange={(e) => setParam({ status: e.target.value })}
            options={[{ value: '', label: 'All statuses' }, ...Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }))]} />
          <SelectField label="Payment status" value={paymentStatus} onChange={(e) => setParam({ paymentStatus: e.target.value })}
            options={[{ value: '', label: 'All payment statuses' }, ...Object.entries(PAYMENT_STATUS).map(([value, s]) => ({ value, label: s.label }))]} />
          <TextField label="Delivery date" type="date" value={deliveryDate} onChange={(e) => setParam({ deliveryDate: e.target.value })} />
          <Button variant="secondary" onClick={() => { setSearch(''); setParams(new URLSearchParams()) }}>Clear Filters</Button>
        </form>
      </section>
      {orders.error && <Alert tone="error" className="mt-6">{orders.error.message}</Alert>}
      <div className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <table className="w-full min-w-[960px] text-left text-small">
          <thead className="bg-rose-pale text-ink">
            <tr>
              {['Order Reference', 'Customer', 'Order Type', 'Order Date', 'Delivery Date', 'Total', 'Order Status', 'Payment Status', 'Actions'].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {!data && orders.loading && <tr><td colSpan={9} className="p-6"><Spinner label="Loading orders" /></td></tr>}
            {data?.content.length === 0 && <tr><td colSpan={9} className="p-6 text-center text-muted">No orders match these filters.</td></tr>}
            {data?.content.map((o) => (
              <tr key={o.reference}>
                <td className="px-4 py-3 font-semibold text-rose"><Link to={encodeURIComponent(o.reference)}>{o.reference}</Link></td>
                <td className="px-4 py-3">{o.customerName}</td>
                <td className="px-4 py-3">{ORDER_TYPE_LABEL[o.orderType]}<br /><span className="text-caption text-muted">{o.itemSummary}</span></td>
                <td className="px-4 py-3">{formatDate(o.placedAt)}</td>
                <td className="px-4 py-3">{o.deliveryDate ? formatDate(o.deliveryDate) : '-'}<br /><span className="text-caption text-muted">{o.deliveryDateKind === 'CONFIRMED' ? 'Confirmed' : 'Requested'}</span></td>
                <td className="px-4 py-3 font-semibold">{o.total != null ? formatMoney(o.total) : 'Quote Pending'}</td>
                <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                <td className="px-4 py-3"><PaymentStatusBadge status={o.paymentStatus} /><br /><span className="text-caption text-muted">{o.paymentStatus === 'NOT_DUE' ? 'After acceptance' : PAYMENT_METHOD_LABEL[o.paymentMethod]}</span></td>
                <td className="px-4 py-3"><Link to={encodeURIComponent(o.reference)} className="text-rose">{o.status === 'SUBMITTED' ? 'Review Request' : 'View Details'}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data && (
        <div className="mt-4 flex items-center justify-between text-small text-muted">
          <span>Showing {data.content.length} of {data.totalElements} orders</span>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
            <span>{page + 1} / {Math.max(1, data.totalPages)}</span>
            <Button variant="ghost" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
          </div>
        </div>
      )}
    </div>
  )
}
