import { Fragment, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Card, EmptyState, Spinner, StatusBadge, Tabs, TextField } from '../../../components/ui'
import OwnerHeader from '../../../components/common/OwnerHeader.jsx'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { downloadExport, fetchReport } from '../api/deliveryOpsApi.js'
import { PAYMENT_STATUS_LABEL, prettyStatus } from '../utils/deliveryStatus.js'
import { percent, todayInColombo } from '../../finance/utils/financeFormat.js'

const TABS = [
  { value: 'sales', label: 'Sales Report' },
  { value: 'inventory', label: 'Inventory Report' },
  { value: 'financial', label: 'Financial Report' },
  { value: 'order-profit', label: 'Order Profit Report' },
]
const m = (v) => (v == null ? '—' : formatMoney(v))

/** A13 Reports and Analytics. Figures come from Orders, Inventory and Payments; nothing is recalculated here. */
export default function OwnerReportsPage() {
  const today = todayInColombo()
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today })
  const [draft, setDraft] = useState(range)
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const [tab, setTab] = useState(TABS.some((t) => t.value === requestedTab) ? requestedTab : 'sales')
  const [exporting, setExporting] = useState({ busy: false, error: null })
  const key = `${range.from}_${range.to}`
  const financial = useRemote(() => fetchReport('financial', range), `fin-${key}`)
  const report = useRemote(() => (tab === 'financial' ? Promise.resolve(null) : fetchReport(tab, range)), `${tab}-${key}`)

  useEffect(() => {
    if (tab === 'order-profit' && report.data && window.location.hash === '#incomplete-costing') {
      document.getElementById('incomplete-costing')?.scrollIntoView({ block: 'start' })
    }
  }, [tab, report.data])

  function changeTab(value) {
    setTab(value)
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (value === 'sales') next.delete('tab')
      else next.set('tab', value)
      return next
    })
  }

  async function exportReport() {
    setExporting({ busy: true, error: null })
    try {
      await downloadExport(tab === 'sales' ? 'sales' : tab, range)
      setExporting({ busy: false, error: null })
    } catch (error) {
      setExporting({ busy: false, error })
    }
  }

  return (
    <div>
      <OwnerHeader eyebrow="Workspace / Business Performance" title="Reports and Analytics"
        intro="Review recorded activity and estimated order profit. Order profit is not business net profit."
        actions={<Button variant="secondary" onClick={exportReport} loading={exporting.busy}>Export Report</Button>} />
      {exporting.error && <Alert className="mb-4" tone="error">{exporting.error.message}</Alert>}
      <Card>
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setRange(draft) }}>
          <div className="mr-auto">
            <p className="text-label">Date range</p>
            <p className="text-small text-muted">{formatDate(range.from)} – {formatDate(range.to)} · Asia/Colombo</p>
          </div>
          <TextField label="From" type="date" value={draft.from} max={draft.to} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
          <TextField label="To" type="date" value={draft.to} max={today} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
          <Button type="submit" variant="secondary">Select Date Range</Button>
        </form>
      </Card>
      {financial.error && <Alert className="mt-4" tone="error">{financial.error.message}</Alert>}
      <div className="mt-4 grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {(financial.data?.figures ?? Array(6).fill(null)).map((f, i) => (
          <div key={f?.key ?? i} className="min-w-0 rounded-card border border-border bg-surface p-4">
            <p className="text-small text-muted">{f?.label ?? '…'}</p>
            <p className="mt-3 break-words text-xl font-medium tabular-nums xl:text-2xl">{f ? m(f.amount) : ''}</p>
            <p className="mt-2 text-caption text-muted">{f?.basis}</p>
          </div>
        ))}
      </div>
      <Tabs className="mt-6" tabs={TABS} value={tab} onChange={changeTab} label="Report types" />
      <div className="mt-4">
        {tab === 'financial' ? <FinancialTab report={financial.data} />
          : report.error ? <Alert tone="error">{report.error.message}</Alert>
            : !report.data || report.loading ? <Spinner label="Loading report" />
              : tab === 'sales' ? <SalesTab r={report.data} />
                : tab === 'inventory' ? <InventoryTab r={report.data} /> : <ProfitTab r={report.data} />}
      </div>
    </div>
  )
}

function Panel({ title, subtitle, children, className }) {
  return (
    <Card className={className}>
      <h2 className="text-2xl">{title}</h2>
      {subtitle && <p className="mt-1 text-caption text-muted">{subtitle}</p>}
      <div className="mt-3">{children}</div>
    </Card>
  )
}

function Rows({ rows }) {
  return (
    <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-small">
      {rows.map(([k, v]) => <Fragment key={k}><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></Fragment>)}
    </dl>
  )
}

function Bars({ items, empty }) {
  const max = Math.max(0, ...items.map((i) => Number(i.value) || 0))
  if (items.length === 0 || max === 0) return <p className="text-small text-muted">{empty}</p>
  return (
    <ul className="flex flex-col gap-2" role="list">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[4.5rem_minmax(0,1fr)_7rem] items-center gap-3 text-small">
          <span className="text-muted">{i.label}</span>
          <span className="h-3 rounded-full bg-cream" aria-hidden>
            <span className="block h-3 rounded-full bg-rose" style={{ width: `${(Number(i.value) / max) * 100}%` }} />
          </span>
          <span className="text-right font-medium">{formatMoney(i.value)}</span>
        </li>
      ))}
    </ul>
  )
}

function Notes({ notes, reconciliation }) {
  return (
    <div className="mt-4 flex flex-col gap-2">
      {reconciliation && (
        <Alert tone={reconciliation.reconciled ? 'success' : 'warning'}>
          {reconciliation.check}: {reconciliation.reconciled ? 'matches' : `report ${m(reconciliation.reportValue)} vs payments ${m(reconciliation.financeValue)}`}.
        </Alert>
      )}
      <ul className="flex flex-col gap-1 text-caption text-muted">{notes.map((n) => <li key={n}>{n}</li>)}</ul>
    </div>
  )
}

function SalesTab({ r }) {
  const days = r.daily.filter((d) => Number(d.sales) > 0).map((d) => ({ label: formatDate(d.date, { day: 'numeric', month: 'short' }), value: d.sales }))
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel title="Sales over time" subtitle="Recorded sales by confirmation date · LKR">
          <Bars items={days} empty="No sales in this period." />
        </Panel>
        <Panel title="Order mix">
          <Rows rows={[
            ['Confirmed orders', r.confirmedOrders],
            ['Cancelled (excluded)', r.cancelledOrders],
            ...r.byOrderType.map((b) => [`${b.label} order sales`, m(b.amount)]),
            ['Delivery charges included', m(r.deliveryCharges)],
            ['Average order value', m(r.averageOrderValue)],
          ]} />
          <p className="mt-3 text-caption text-muted">
            Completed: {r.byOrderStatus.find((b) => b.key === 'COMPLETED')?.count ?? 0}. Sales include confirmed orders; completion is based on fulfilment status.
          </p>
        </Panel>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel title="Payments" subtitle="Cash view, separate from sales">
          <Rows rows={[
            ['Payments received', m(r.paymentsReceived)],
            ['Refunds paid', m(r.refundsPaid)],
            ['Net received', m(r.netReceived)],
            ['Outstanding on these orders', m(r.outstandingForPeriodOrders)],
            ...r.byPaymentStatus.map((b) => [`${PAYMENT_STATUS_LABEL[b.key] ?? b.label} (${b.count})`, m(b.amount)]),
          ]} />
        </Panel>
        <Panel title="Sales by category" subtitle="Item values, delivery excluded">
          {r.byCategory.length ? <Rows rows={r.byCategory.map((b) => [b.label, m(b.amount)])} /> : <p className="text-small text-muted">No items.</p>}
        </Panel>
        <Panel title="Best-selling products" subtitle="Ranked by recorded sales value">
          {r.topProducts.length ? <Rows rows={r.topProducts.map((p) => [`${p.name} × ${p.quantity}`, m(p.itemValue)])} /> : <p className="text-small text-muted">No items.</p>}
        </Panel>
      </div>
      <Notes notes={r.notes} reconciliation={r.reconciliation} />
    </>
  )
}

function InventoryTab({ r }) {
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Stock now">
          <Rows rows={[
            ['Tracked products', r.trackedProducts],
            ['Available units', r.availableUnits],
            ['Reserved for orders', r.reservedUnits],
            ['Low stock variants', r.lowStockVariants],
            ['Out of stock variants', r.outOfStockVariants],
            ['Stock value (average cost)', m(r.stockValue)],
          ]} />
        </Panel>
        <Panel title="Purchases in period">
          <Rows rows={[
            ['Purchases', r.purchasesInPeriod],
            ['Purchase value', m(r.purchaseValueInPeriod)],
            ['Pending receipts (now)', r.pendingReceipts],
            ['Outstanding to suppliers (now)', m(r.outstandingSupplierPayments)],
          ]} />
        </Panel>
        <Panel title="Stock movements in period">
          {r.movements.length ? <Rows rows={r.movements.map((x) => [`${prettyStatus(x.type)} (${x.movements})`, `${x.onHandChange > 0 ? '+' : ''}${x.onHandChange} on hand`])} />
            : <p className="text-small text-muted">No movements.</p>}
        </Panel>
      </div>
      <Panel className="mt-4" title="Needs attention" subtitle="Low and out of stock items">
        {r.attention.length === 0 ? <EmptyState title="All stock levels are fine" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-small">
              <thead className="text-caption uppercase text-muted"><tr><th className="py-2">Product</th><th>Variant</th><th>Available</th><th>Threshold</th><th>Status</th></tr></thead>
              <tbody>
                {r.attention.map((s) => (
                  <tr key={s.variantId} className="border-t border-border">
                    <td className="py-2">{s.productName}</td><td>{s.variantLabel}</td><td>{s.available}</td><td>{s.lowStockThreshold}</td>
                    <td><StatusBadge tone={s.stockStatus === 'OUT_OF_STOCK' ? 'danger' : 'warning'}>{prettyStatus(s.stockStatus)}</StatusBadge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Notes notes={r.notes} />
    </>
  )
}

function FinancialTab({ report }) {
  if (!report) return <Spinner label="Loading report" />
  const s = report.summary
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Sales and customer payments">
          <Rows rows={[
            ['Sales (confirmed orders)', m(s.customers.confirmedSales)],
            ['Payments received', m(s.customers.paymentsReceived)],
            ['Refunds paid', m(s.customers.refundsPaid)],
            ['Net received', m(s.customers.netReceived)],
            ['Outstanding now', m(s.customers.outstandingNow)],
            ['Receipts awaiting verification', s.customers.awaitingVerification],
          ]} />
        </Panel>
        <Panel title="Direct order profit" subtitle="Confirmed orders only · not business net profit">
          <Rows rows={[
            ['Orders', s.orderProfit.orders],
            ['Sales value', m(s.orderProfit.salesValue)],
            ['Estimated direct costs', m(s.orderProfit.estimatedCost)],
            ['Estimated profit', `${m(s.orderProfit.estimatedProfit)} (${percent(s.orderProfit.estimatedMarginPercent)})`],
            ['Actual profit (complete orders)', `${m(s.orderProfit.actualProfit)} (${percent(s.orderProfit.actualMarginPercent)})`],
            ['Orders with incomplete costing', <Link className="text-rose underline-offset-2 hover:underline" to="/owner/reports?tab=order-profit#incomplete-costing">{s.orderProfit.incompleteOrders} · View orders</Link>],
          ]} />
        </Panel>
        <Panel title="Suppliers and service providers">
          <Rows rows={[
            ['Supplier purchases', m(s.suppliers.incurred)],
            ['Paid to suppliers', m(s.suppliers.paid)],
            ['Owed to suppliers now', m(s.suppliers.outstandingNow)],
            ['Outsourced job costs', m(s.serviceProviders.incurred)],
            ['Paid to providers', m(s.serviceProviders.paid)],
            ['Owed to providers now', m(s.serviceProviders.outstandingNow)],
          ]} />
        </Panel>
        <Panel title="Expenses and cash">
          <Rows rows={[
            ['General operating expenses', m(s.expenses.general)],
            ['Order-linked direct costs', m(s.expenses.directOrderCosts)],
            ...Object.entries(s.expenses.generalByCategory).map(([k, v]) => [`· ${k}`, m(v)]),
            ['Money in', m(s.cash.moneyIn)],
            ['Money out', m(s.cash.moneyOut)],
            ['Net cash movement', m(s.cash.net)],
          ]} />
        </Panel>
      </div>
      <Notes notes={s.notes} />
    </>
  )
}

function ProfitTab({ r }) {
  const rows = [...r.rows].sort((a, b) => Number(a.actualComplete) - Number(b.actualComplete))
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[['Sales value', m(r.salesValue)], ['Estimated profit', `${m(r.estimatedProfit)} · ${percent(r.estimatedMarginPercent)}`],
          ['Actual profit', `${m(r.actualProfit)} · ${percent(r.actualMarginPercent)}`]]
          .map(([k, v]) => <div key={k} className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">{k}</p><p className="mt-2 text-2xl font-medium">{v}</p></div>)}
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Incomplete costing</p><Link to="#incomplete-costing" className="mt-2 inline-block text-2xl font-medium text-rose hover:underline">{r.incompleteOrders} of {r.orders}</Link></div>
      </div>
      <div id="incomplete-costing" className="mt-4 scroll-mt-6">
        <p className="mb-2 text-small text-muted">Open an order to review its costing panel. Expand each missing item for the reason, or use the full explanation on the order page.</p>
      <Card className="overflow-x-auto p-0">
        {r.rows.length === 0 ? <div className="p-6"><EmptyState title="No confirmed orders in this period" /></div> : (
          <table className="w-full min-w-[900px] text-left text-small">
            <thead className="bg-rose-pale text-label">
              <tr>{['Order', 'Confirmed', 'Sales value', 'Estimated cost', 'Estimated profit', 'Actual profit', 'Margin', 'Costing'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.orderReference} className="border-t border-border">
                  <td className="px-4 py-3"><Link className="text-rose hover:underline" to={`/owner/orders/${o.orderReference}`}>{o.orderReference}</Link></td>
                  <td className="px-4 py-3">{formatDate(o.confirmedOn)}</td>
                  <td className="px-4 py-3">{m(o.salesValue)}</td>
                  <td className="px-4 py-3">{m(o.estimatedCost)}</td>
                  <td className="px-4 py-3">{m(o.estimatedProfit)}</td>
                  <td className="px-4 py-3">{m(o.actualProfit)}</td>
                  <td className="px-4 py-3">{percent(o.actualComplete ? o.actualMarginPercent : o.estimatedMarginPercent)}</td>
                  <td className="px-4 py-3">
                    {o.actualComplete ? <StatusBadge tone="success">Complete</StatusBadge>
                      : <details className="min-w-32">
                        <summary className="cursor-pointer list-none"><StatusBadge tone="warning">{o.missing.length} missing · View</StatusBadge></summary>
                        <ul className="mt-2 min-w-56 list-disc space-y-1 pl-4 text-caption text-muted">
                          {o.missing.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      </details>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      </div>
      <Notes notes={r.notes} reconciliation={r.reconciliation} />
    </>
  )
}
