import { Alert, Spinner, StatusBadge } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatMoney } from '../../../utils/format.js'
import { fetchOrderCosting } from '../api/financeApi.js'
import { COST_STATUS, percent } from '../utils/financeFormat.js'

const money = (v) => (v == null ? '—' : formatMoney(v))

/**
 * Owner-only order costing and profit panel (A04 / A05). Estimated and actual figures are shown side by side and
 * never mixed: the actual profit appears only once every direct cost is actual. Nothing here is shared with customers.
 */
export default function OrderCostingPanel({ orderReference, refreshKey = 0 }) {
  const remote = useRemote(() => fetchOrderCosting(orderReference), `${orderReference}#${refreshKey}`)
  const c = remote.data
  return (
    <section className="rounded-card bg-cream p-5" aria-labelledby="costing-title">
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
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[360px] text-small">
              <caption className="sr-only">Direct order costs</caption>
              <thead className="text-left text-muted">
                <tr><th className="py-1 pr-2 font-normal">Cost</th><th className="py-1 pr-2 text-right font-normal">Estimated</th><th className="py-1 pr-2 text-right font-normal">Actual</th><th className="py-1 font-normal">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {c.components.map((k) => {
                  const s = COST_STATUS[k.status] ?? { label: k.status, tone: 'neutral' }
                  return (
                    <tr key={k.component}>
                      <td className="py-2 pr-2">{k.label}<span className="block text-caption text-muted">{k.source}</span></td>
                      <td className="py-2 pr-2 text-right">{money(k.estimated)}</td>
                      <td className="py-2 pr-2 text-right">{money(k.actual)}</td>
                      <td className="py-2"><StatusBadge tone={s.tone}>{s.label}</StatusBadge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-small">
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
