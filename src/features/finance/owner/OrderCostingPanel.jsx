import { Alert, Spinner, StatusBadge } from '../../../components/ui'
import { Link } from 'react-router'
import { PATHS } from '../../../constants/routes.js'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatMoney } from '../../../utils/format.js'
import { fetchOrderCosting } from '../api/financeApi.js'
import { COST_STATUS, percent } from '../utils/financeFormat.js'

const money = (v) => (v == null ? '—' : formatMoney(v))

function costLink(component, status, orderReference) {
  switch (component) {
    case 'GOODS':
      return ['Open inventory', '/owner/inventory']
    case 'OUTSOURCED':
      return ['Manage order jobs', `/owner/jobs?${new URLSearchParams({ order: orderReference })}`]
    case 'COURIER':
      if (status === 'NOT_APPLICABLE') return null
      return ['Open delivery details', `${PATHS.OWNER_DELIVERY}?${new URLSearchParams({ order: orderReference })}`]
    case 'DIRECT_EXPENSES':
      return ['Manage linked expenses', `/owner/expenses?${new URLSearchParams({ orderReference })}`]
    default:
      return null
  }
}

function CostComponent({ component, orderReference }) {
  const status = COST_STATUS[component.status] ?? { label: component.status, tone: 'neutral' }
  const link = costLink(component.component, component.status, orderReference)

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-input border border-border bg-surface p-3 text-small">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold [overflow-wrap:anywhere]">{component.label}</h3>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      <p className="text-caption text-muted">{component.source}</p>
      <dl className="grid grid-cols-2 gap-3 tabular-nums [overflow-wrap:anywhere]">
        <div>
          <dt className="text-caption text-muted">Estimated</dt>
          <dd>{money(component.estimated)}</dd>
        </div>
        <div>
          <dt className="text-caption text-muted">Actual</dt>
          <dd className="font-semibold">{money(component.actual)}</dd>
        </div>
      </dl>
      {link && (
        <Link className="mt-auto w-fit py-1 font-semibold text-rose underline underline-offset-4" to={link[1]}>
          {link[0]}
        </Link>
      )}
    </li>
  )
}

/**
 * Owner-only order costing and profit panel (A04 / A05). Estimated and actual figures are shown side by side and
 * never mixed: the actual profit appears only once every direct cost is actual. Nothing here is shared with customers.
 */
export default function OrderCostingPanel({ orderReference, refreshKey = 0 }) {
  const remote = useRemote(() => fetchOrderCosting(orderReference), `${orderReference}#${refreshKey}`)
  const c = remote.data
  return (
    <section className="@container min-w-0 rounded-card bg-cream p-5" aria-labelledby="costing-title">
      <p className="text-caption font-semibold uppercase">Owner only / not shared</p>
      <h2 id="costing-title" className="mt-1 text-2xl">Order costing and profit</h2>
      {remote.error && <Alert tone="error" className="mt-3">{remote.error.message}</Alert>}
      {!c ? <Spinner label="Loading costing" /> : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
            <dt className="text-muted">Sales value</dt>
            <dd className="text-right font-semibold">{c.sales ? formatMoney(c.sales.salesValue) : 'Not confirmed yet'}</dd>
            {c.sales && Number(c.sales.refunds) > 0 && (<><dt className="text-muted">Refunds deducted</dt><dd className="text-right">−{formatMoney(c.sales.refunds)}</dd></>)}
          </dl>
          {!c.sales && (
            <Alert className="mt-3" tone="warning" title="Profit needs a confirmed sales total">
              {c.orderType === 'CUSTOM'
                ? <>Review and send the quotation, then profit becomes available after the customer accepts it. <Link className="font-semibold underline" to={`/owner/orders/${encodeURIComponent(orderReference)}/quotation`}>Open this order’s quotation</Link>.</>
                : 'Confirm the order total first. You can still review the cost estimates below.'}
            </Alert>
          )}
          <ul className="mt-3 grid gap-2 @lg:grid-cols-2" aria-label="Direct order costs">
            {c.components.map((component) => (
              <CostComponent key={component.component} component={component} orderReference={c.orderReference} />
            ))}
          </ul>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-small [overflow-wrap:anywhere]">
            <dt className="text-muted" />
            <dd className="text-right text-muted">Estimated</dd>
            <dd className="text-right text-muted">Actual</dd>
            <dt className="text-muted">Direct costs</dt>
            <dd className="text-right">{money(c.estimated.totalCost)}</dd>
            <dd className="text-right">{c.actualComplete ? money(c.actual.totalCost) : `${money(c.actualCostsRecorded)} so far`}</dd>
            <dt className="font-semibold">Order profit</dt>
            <dd className="text-right font-semibold">{money(c.estimated.profit)}</dd>
            <dd className="text-right font-semibold">{c.actualComplete ? money(c.actual.profit) : 'Incomplete'}</dd>
            <dt className="text-muted">Margin</dt>
            <dd className="text-right">{percent(c.estimated.marginPercent)}</dd>
            <dd className="text-right">{c.actualComplete ? percent(c.actual.marginPercent) : '—'}</dd>
          </dl>
          {c.missing.length > 0 && (
            <div className="mt-3 rounded-input border border-warning/30 bg-warning-pale p-3 text-caption text-warning">
              <p className="font-semibold">Actual costing is incomplete</p>
              <ul className="mt-1 list-disc pl-4">{c.missing.map((m) => <li key={m}>{m}</li>)}</ul>
            </div>
          )}
          {c.jobs.length > 0 && (
            <details className="mt-3 text-small">
              <summary className="cursor-pointer text-rose">Jobs ({c.jobs.length})</summary>
              <ul className="mt-2 flex flex-col gap-1">
                {c.jobs.map((j) => (
                  <li key={j.jobReference}>{j.jobReference} · {j.providerName ?? 'Internal'} · est. {money(j.estimatedCost)} · actual {money(j.actualCost)}{j.paidToProvider ? ` · paid ${formatMoney(j.paidToProvider)}` : ''}</li>
                ))}
              </ul>
            </details>
          )}
          {c.directExpenses.length > 0 && (
            <details className="mt-2 text-small">
              <summary className="cursor-pointer text-rose">Linked expenses ({c.directExpenses.length})</summary>
              <ul className="mt-2 flex flex-col gap-1">
                {c.directExpenses.map((e) => <li key={e.id}>{e.reference} · {e.payee} · {formatMoney(e.amount)}</li>)}
              </ul>
            </details>
          )}
          <ul className="mt-3 flex flex-col gap-1 text-caption text-muted">{c.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </>
      )}
    </section>
  )
}
