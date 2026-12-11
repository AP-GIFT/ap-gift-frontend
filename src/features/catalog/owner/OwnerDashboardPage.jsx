import { Link } from 'react-router'
import { Alert, Button, Spinner, StatusBadge } from '../../../components/ui'
import { formatDate } from '../../../utils/format.js'
import { fetchDashboard } from '../api/catalogApi.js'
import { useRemote } from '../hooks/useRemote.js'
import { formatPrice } from '../utils/catalogFormat.js'
import OwnerHeader, { StatCard } from './OwnerHeader.jsx'
import { useState } from 'react'

const MODULE_NAMES = {
  M3_PERSONALIZATION: 'Module 3',
  M4_ORDERS: 'Module 4',
  M5_QUOTATIONS: 'Module 5',
  M6_INVENTORY: 'Module 6',
  M7_FINANCE: 'Module 7',
  M8_DELIVERY: 'Module 8',
}

const RANGES = [
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
]

function isoDaysAgo(days) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(new Date())
  const d = new Date(`${today}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

const ok = (section) => section?.status === 'AVAILABLE'
const why = (section) => (ok(section) ? null : section?.status === 'ERROR' ? 'Could not load right now' : `Arrives with ${MODULE_NAMES[section?.sourceModule] ?? 'a later module'}`)

function Unavailable({ section }) {
  return (
    <div className="rounded-input border border-dashed border-border bg-cream p-6 text-center text-small text-muted">
      {section?.message ?? 'Not available right now.'}
    </div>
  )
}

/** Bar chart of recorded daily sales from Module 7. Values are only shown when the source is connected. */
function SalesChart({ days }) {
  const max = Math.max(...days.map((d) => Number(d.amount) || 0), 1)
  return (
    <div>
      <div className="flex h-48 items-end gap-3 border-b border-border" role="img"
        aria-label={`Daily recorded sales: ${days.map((d) => `${formatDate(d.date)} ${formatPrice(d.amount)}`).join(', ')}`}>
        {days.map((d, i) => {
          const value = Number(d.amount) || 0
          return (
            <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-caption text-muted">{value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}</span>
              <div className={`w-full max-w-10 rounded-t-md ${i === days.length - 1 ? 'bg-rose' : 'bg-rose-pale'}`}
                style={{ height: `${Math.max(2, (value / max) * 85)}%` }} />
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex gap-3">
        {days.map((d) => (
          <span key={d.date} className="flex-1 text-center text-caption text-muted">{formatDate(d.date, { day: 'numeric', month: 'short' })}</span>
        ))}
      </div>
    </div>
  )
}

/** A02 Dashboard Overview (43:36640). Catalog data is live; other blocks come from their modules when built. */
export default function OwnerDashboardPage() {
  const [range, setRange] = useState(7)
  const [recentOrdersPage, setRecentOrdersPage] = useState(0)
  const to = isoDaysAgo(0)
  const from = isoDaysAgo(range - 1)
  const { data, error, loading, reload } = useRemote(() => fetchDashboard(from, to), `${from}:${to}`)

  if (error && !data) {
    return <Alert tone="error" action={<Button size="sm" variant="secondary" onClick={reload}>Try again</Button>}>{error.message}</Alert>
  }
  if (!data) return <div className="flex justify-center py-24"><Spinner label="Loading dashboard" /></div>

  const { catalog, orders, finance, deliveries, inventory, quotations, designApprovals } = data
  const attention = [
    { label: 'Custom requests awaiting review', to: '/owner/orders?tab=custom', section: quotations, value: quotations.data?.customRequestsAwaitingReview },
    { label: 'Payments awaiting verification', to: '/owner/payments', section: finance, value: finance.data?.paymentsAwaitingVerification },
    { label: 'Upcoming deliveries', to: '/owner/delivery', section: deliveries, value: deliveries.data?.upcomingCount },
    { label: 'Low stock products', to: '/owner/inventory', section: inventory, value: inventory.data?.lowStockCount },
    { label: 'Pending design approvals', to: '/owner/designs', section: designApprovals, value: designApprovals.data?.pendingDesignApprovals },
    { label: 'Overdue outsourced jobs', to: '/owner/jobs', section: quotations, value: quotations.data?.overdueOutsourcedJobs },
  ]

  return (
    <div className={loading ? 'opacity-70' : undefined}>
      <OwnerHeader
        eyebrow="Owner workspace / Overview"
        title="Business overview"
        intro={`${formatDate(data.from, { day: 'numeric', month: 'long' })} – ${formatDate(data.to, { day: 'numeric', month: 'long', year: 'numeric' })}`}
        actions={<Link to="/owner/orders" className="inline-flex h-11 items-center rounded-input border border-rose bg-surface px-5 text-button text-rose hover:bg-rose-pale">View Orders</Link>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total Orders" value={orders.data?.totalOrders} note="Across all orders" unavailable={why(orders)} />
        <StatCard label="Pending Custom Requests" value={quotations.data?.customRequestsAwaitingReview} note="Require owner review" unavailable={why(quotations)} />
        <StatCard label="Sales Revenue" value={formatPrice(finance.data?.salesRevenue)} note="Recorded sales" unavailable={why(finance)} />
        <StatCard label="Outstanding Payments" value={formatPrice(finance.data?.outstandingPayments)} note="Unsettled balances" unavailable={why(finance)} />
        <StatCard label="Upcoming Deliveries" value={deliveries.data?.upcomingCount} note="Next 7 days" unavailable={why(deliveries)} />
        <StatCard label="Low Stock Products" value={inventory.data?.lowStockCount} note="Below stock threshold" unavailable={why(inventory)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <section className="rounded-card border border-border bg-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-2xl">Sales Overview</h2>
              <p className="mt-1 text-small text-muted">Daily recorded sales · LKR</p>
            </div>
            <label className="flex flex-col gap-1 text-small">
              Date range
              <select value={range} onChange={(e) => setRange(Number(e.target.value))} className="h-10 rounded-input border border-border bg-surface px-3">
                {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-6">
            {ok(finance) && finance.data.dailySales?.length > 0 ? <SalesChart days={finance.data.dailySales} /> : <Unavailable section={ok(finance) ? { message: 'No sales recorded in this range.' } : finance} />}
          </div>
        </section>

        <section className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-2xl">Needs Your Attention</h2>
          <ul className="mt-4 divide-y divide-border">
            {attention.map((item) => (
              <li key={item.label}>
                <Link to={item.to} className="flex items-center justify-between gap-3 py-3 text-small hover:underline focus-visible:rounded-input focus-visible:outline-2 focus-visible:outline-rose">
                  <span className={ok(item.section) && item.value > 0 ? 'text-rose' : 'text-ink'}>{item.label}</span>
                  {ok(item.section) ? (
                    <span className="flex size-7 items-center justify-center rounded-full bg-rose-pale text-caption">{item.value}</span>
                  ) : (
                    <span className="text-caption text-muted">{MODULE_NAMES[item.section.sourceModule]}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl">Recent Orders</h2>
          <Link to="/owner/orders" className="text-small text-rose hover:underline">View all orders →</Link>
        </div>
        <div className="mt-4">
          {ok(orders) ? (
            orders.data.recentOrders.length === 0 ? <Unavailable section={{ message: 'No orders yet.' }} /> : (
              <>
                <div className="overflow-x-auto rounded-card border border-border bg-surface">
                <table className="w-full min-w-[48rem] text-left text-small">
                  <thead className="bg-rose-pale text-ink">
                    <tr>{['Order Reference', 'Customer', 'Order Type', 'Total', 'Order Status', 'Payment Status'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.data.recentOrders.slice(recentOrdersPage * 10, (recentOrdersPage + 1) * 10).map((o) => (
                      <tr key={o.orderReference}>
                        <td className="px-4 py-3 font-medium text-rose">{o.orderReference}</td>
                        <td className="px-4 py-3">{o.customerName}</td>
                        <td className="px-4 py-3">{o.orderType}<span className="block text-caption text-muted">{o.itemSummary}</span></td>
                        <td className="px-4 py-3 font-medium">{o.total ? formatPrice(o.total) : 'Quote pending'}</td>
                        <td className="px-4 py-3">{o.orderStatus}</td>
                        <td className="px-4 py-3 text-caption">{o.paymentStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                {Math.ceil(orders.data.recentOrders.length / 10) > 1 && (
                  <div className="mt-4 flex justify-end gap-2">
                    <Button size="sm" variant="ghost" disabled={recentOrdersPage === 0} onClick={() => setRecentOrdersPage(recentOrdersPage - 1)}>Previous</Button>
                    <Button size="sm" variant="ghost" disabled={(recentOrdersPage + 1) * 10 >= orders.data.recentOrders.length} onClick={() => setRecentOrdersPage(recentOrdersPage + 1)}>Next</Button>
                  </div>
                )}
              </>
            )
          ) : <Unavailable section={orders} />}
        </div>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-card border border-border bg-surface p-6">
          <h2 className="text-2xl">Upcoming Deliveries</h2>
          <div className="mt-4">
            {ok(deliveries) ? (
              deliveries.data.upcoming.length === 0 ? <p className="text-small text-muted">No deliveries in the next 7 days.</p> : (
                <ul className="divide-y divide-border">
                  {deliveries.data.upcoming.map((d) => (
                    <li key={d.orderReference} className="flex flex-wrap items-center justify-between gap-2 py-3 text-small">
                      <span className="font-medium text-rose">{d.orderReference}</span>
                      <span>{formatDate(d.deliveryDate, { dateStyle: 'long' })}</span>
                      <StatusBadge tone="accent">{d.status}</StatusBadge>
                    </li>
                  ))}
                </ul>
              )
            ) : <Unavailable section={deliveries} />}
          </div>
        </section>

        <section className="rounded-card border border-border bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl">Catalog</h2>
            <Link to="/owner/products" className="text-small text-rose hover:underline">Manage products →</Link>
          </div>
          {ok(catalog) && (
            <dl className="mt-4 grid grid-cols-2 gap-4 text-small">
              {[
                ['Active products', catalog.data.activeProducts],
                ['Inactive products', catalog.data.inactiveProducts],
                ['Quote-required products', catalog.data.quotationRequiredProducts],
                ['Personalisable products', catalog.data.personalisableProducts],
                ['Active categories', catalog.data.activeCategories],
                ['Archived products', catalog.data.archivedProducts],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-2xl font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {ok(inventory) && inventory.data.items.length > 0 && (
            <ul className="mt-4 border-t border-border pt-4 text-small">
              {inventory.data.items.map((i) => (
                <li key={i.variantId} className="flex justify-between py-1"><span>{i.productName} · {i.variantLabel}</span><span className="text-warning">{i.availableQuantity} left</span></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
