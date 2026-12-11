import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import { Alert, Card, Spinner, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatMoney } from '../../../utils/format.js'
import { fetchFinancialSummary } from '../api/financeApi.js'
import { percent, todayInColombo } from '../utils/financeFormat.js'

function Figure({ label, value, hint }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <p className="text-small text-muted">{label}</p>
      <p className="mt-2 text-2xl font-medium">{value}</p>
      {hint && <p className="text-caption text-muted">{hint}</p>}
    </div>
  )
}

function Block({ title, rows }) {
  return (
    <Card>
      <h3 className="text-xl">{title}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-small">
        {rows.map(([k, v]) => <Fragment key={k}><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></Fragment>)}
      </dl>
    </Card>
  )
}

const m = (v) => (v == null ? '—' : formatMoney(v))

/** Financial summary for a date range (sales, payments, payables, expenses and order profit). Owner only. */
export default function FinancialSummaryPanel() {
  const today = todayInColombo()
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today })
  const remote = useRemote(() => fetchFinancialSummary(range), `${range.from}_${range.to}`)
  const s = remote.data
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="grid gap-3 sm:grid-cols-2 md:max-w-lg">
          <TextField label="From" type="date" value={range.from} max={range.to} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} />
          <TextField label="To" type="date" value={range.to} max={today} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} />
        </div>
      </Card>
      {remote.error && <Alert tone="error">{remote.error.message}</Alert>}
      {!s ? <Spinner label="Loading summary" /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Figure label="Sales (confirmed orders)" value={m(s.customers.confirmedSales)} hint={`${s.customers.confirmedOrders} order(s)`} />
            <Figure label="Customer payments received" value={m(s.customers.netReceived)} hint={`after ${m(s.customers.refundsPaid)} refunds`} />
            <Figure label="Customer outstanding (now)" value={m(s.customers.outstandingNow)} hint={`${s.customers.awaitingVerification} receipt(s) awaiting verification`} />
            <Figure label="Estimated order profit" value={m(s.orderProfit.estimatedProfit)} hint={`margin ${percent(s.orderProfit.estimatedMarginPercent)}`} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Block title="Order profit" rows={[
              ['Orders', s.orderProfit.orders],
              ['Sales value', m(s.orderProfit.salesValue)],
              ['Estimated direct costs', m(s.orderProfit.estimatedCost)],
              ['Estimated profit', m(s.orderProfit.estimatedProfit)],
              ['Orders with complete actual costing', s.orderProfit.completeOrders],
              ['Actual profit (complete orders)', m(s.orderProfit.actualProfit)],
              ['Actual margin', percent(s.orderProfit.actualMarginPercent)],
              ['Orders with incomplete costing', <Link className="text-rose underline-offset-2 hover:underline" to="/owner/reports?tab=order-profit#incomplete-costing">{s.orderProfit.incompleteOrders} · View orders</Link>],
            ]} />
            <Block title="Money in and out (not profit)" rows={[
              ['Money in (customer payments)', m(s.cash.moneyIn)],
              ['Money out (suppliers, providers, expenses, refunds)', m(s.cash.moneyOut)],
              ['Net cash movement', m(s.cash.net)],
            ]} />
            <Block title="Suppliers" rows={[
              ['Purchases in period', m(s.suppliers.incurred)],
              ['Paid in period', m(s.suppliers.paid)],
              ['Outstanding now', m(s.suppliers.outstandingNow)],
            ]} />
            <Block title="Service providers" rows={[
              ['Actual job costs in period', m(s.serviceProviders.incurred)],
              ['Paid in period', m(s.serviceProviders.paid)],
              ['Outstanding now', m(s.serviceProviders.outstandingNow)],
            ]} />
            <Block title="Expenses" rows={[
              ['General operating expenses', m(s.expenses.general)],
              ['Order-linked (direct order costs)', m(s.expenses.directOrderCosts)],
              ...Object.entries(s.expenses.generalByCategory).map(([k, v]) => [`· ${k}`, m(v)]),
            ]} />
          </div>
          <ul className="flex flex-col gap-1 text-caption text-muted">{s.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </>
      )}
    </div>
  )
}
