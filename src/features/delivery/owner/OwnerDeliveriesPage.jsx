import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Card, EmptyState, SelectField, Spinner, StatusBadge, Tabs, TextField } from '../../../components/ui'
import OwnerHeader, { StatCard } from '../../../components/common/OwnerHeader.jsx'
import { useRemote } from '../../../hooks/useRemote.js'
import { fetchAvailability } from '../api/deliveryApi.js'
import { fetchCouriers, fetchDeliveries } from '../api/deliveryOpsApi.js'
import { STATUS_OPTIONS, deliveryStatus } from '../utils/deliveryStatus.js'
import { addMonths, dayOfMonth, monthEnd, monthLabel, monthStart, monthWeeks, shortDate } from '../utils/deliveryDates.js'
import { todayInColombo } from '../../finance/utils/paymentFormat.js'
import DeliveryDetailDialog from './DeliveryDetailDialog.jsx'

const TABS = [
  { value: 'list', label: 'Delivery List' },
  { value: 'calendar', label: 'Delivery Calendar' },
]
const DATE_OPTIONS = [
  { value: '', label: 'Any date' },
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'overdue', label: 'Before today' },
]

function dateRange(choice, today) {
  const plus = (days) => {
    const d = new Date(`${today}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
  }
  if (choice === 'today') return { from: today, to: today }
  if (choice === 'week') return { from: today, to: plus(7) }
  if (choice === 'overdue') return { to: plus(-1) }
  return {}
}

/** A11 Delivery Management: delivery list and calendar, courier details, manual status updates. Owner only. */
export default function OwnerDeliveriesPage() {
  const today = todayInColombo()
  const [tab, setTab] = useState('list')
  const [filters, setFilters] = useState({ q: '', date: '', courierId: '', status: '' })
  const [query, setQuery] = useState(filters)
  const [page, setPage] = useState(0)
  const [searchParams, setSearchParams] = useSearchParams()
  const open = searchParams.get('order')
  const couriers = useRemote(fetchCouriers, 'couriers')

  function setOpen(reference) {
    const next = new URLSearchParams(searchParams)
    if (reference) next.set('order', reference)
    else next.delete('order')
    setSearchParams(next, { replace: true })
  }

  useEffect(() => {
    const t = setTimeout(() => { setPage(0); setQuery(filters) }, 300)
    return () => clearTimeout(t)
  }, [filters])

  const params = { q: query.q, status: query.status, courierId: query.courierId, ...dateRange(query.date, today) }
  const list = useRemote(() => fetchDeliveries(params), JSON.stringify(params))
  const counts = list.data?.counts

  return (
    <div>
      <OwnerHeader eyebrow="Workspace / Fulfillment" title="Delivery Management"
        intro="Schedule deliveries and record courier updates manually. No live courier tracking." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Upcoming Deliveries" value={counts?.upcoming ?? '—'} note="Scheduled from today" />
        <StatCard label="Ready for Dispatch" value={counts?.readyForDispatch ?? '—'} note="Packed; awaiting handoff" />
        <StatCard label="With Courier" value={counts?.withCourier ?? '—'} note="Handed to courier or on the way" />
        <StatCard label="Delivery Issues" value={counts?.issues ?? '—'} note="Delayed, returned or failed" />
      </div>
      <Tabs className="mt-6" tabs={TABS} value={tab} onChange={setTab} label="Delivery views" />
      {tab === 'list' ? (
        <>
          <Card className="mt-4">
            <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
              <TextField label="Search by order reference or recipient" placeholder="Search by name or reference…"
                value={filters.q} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} />
              <SelectField label="Delivery date" options={DATE_OPTIONS} value={filters.date}
                onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))} />
              <SelectField label="Courier" value={filters.courierId}
                options={[{ value: '', label: 'All couriers' }, ...(couriers.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))]}
                onChange={(e) => setFilters((f) => ({ ...f, courierId: e.target.value }))} />
              <SelectField label="Delivery status" options={STATUS_OPTIONS} value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))} />
            </div>
          </Card>
          {list.error && <Alert className="mt-4" tone="error">{list.error.message}</Alert>}
          <Card className="mt-4 overflow-x-auto p-0">
            {!list.data ? <div className="p-10"><Spinner label="Loading deliveries" /></div>
              : list.data.rows.length === 0 ? <div className="p-6"><EmptyState title="No deliveries match" description="Confirmed orders with a delivery address appear here." /></div>
                : <DeliveryTable rows={list.data.rows.slice(page * 10, (page + 1) * 10)} onOpen={setOpen} />}
          </Card>
          {list.data && Math.ceil(list.data.rows.length / 10) > 1 && (
            <div className="mt-4 flex justify-end gap-2">
              <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <Button size="sm" variant="ghost" disabled={(page + 1) * 10 >= list.data.rows.length} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          )}
        </>
      ) : (
        <DeliveryMonth today={today} onOpen={setOpen} />
      )}
      {couriers.data?.length === 0 && (
        <Alert className="mt-4" tone="warning">
          No couriers yet. Add your courier services under <Link className="underline" to="/owner/settings">Settings · Delivery Settings</Link>.
        </Alert>
      )}
      <div className="mt-6 rounded-card bg-[#F3E9D8] p-5 text-small">
        <p className="font-medium">Scheduling rules</p>
        <p className="mt-1 text-muted">
          Allow at least three working days. Blocked dates are always unavailable; Saturdays, Sundays and public holidays
          follow Delivery Settings. Cake orders may be scheduled only in approved nearby areas. Courier cost stays private.
        </p>
      </div>
      {open && (
        <DeliveryDetailDialog key={open} reference={open} couriers={couriers.data ?? []} onClose={() => setOpen(null)}
          onChanged={list.reload} />
      )}
    </div>
  )
}

function DeliveryTable({ rows, onOpen }) {
  return (
    <table className="w-full min-w-[980px] text-left text-small">
      <thead className="bg-rose-pale text-label">
        <tr>
          {['Order Reference', 'Recipient', 'Delivery Area', 'Scheduled Delivery Date', 'Courier', 'Tracking Reference', 'Delivery Status', 'Actions']
            .map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const s = deliveryStatus(r.deliveryStatus)
          return (
            <tr key={r.orderReference} className="border-t border-border">
              <td className="px-4 py-3 font-semibold">
                <Link className="text-rose hover:underline" to={`/owner/orders/${r.orderReference}`}>{r.orderReference}</Link>
              </td>
              <td className="px-4 py-3">{r.recipientName}</td>
              <td className="px-4 py-3">{r.deliveryArea ?? r.district}</td>
              <td className="px-4 py-3">{r.confirmedDate ? shortDate(r.confirmedDate) : 'Not confirmed'}</td>
              <td className="px-4 py-3">{r.courierName ?? 'Not assigned'}</td>
              <td className="px-4 py-3">{r.trackingReference ?? '—'}</td>
              <td className="px-4 py-3"><StatusBadge tone={s.tone}>{s.label}</StatusBadge></td>
              <td className="px-4 py-3">
                <Button size="sm" variant={['DELIVERED', 'CANCELLED'].includes(r.deliveryStatus) ? 'ghost' : 'secondary'}
                  onClick={() => onOpen(r.orderReference)}>
                  {['DELIVERED', 'CANCELLED'].includes(r.deliveryStatus) ? 'View Details' : 'Update'}
                </Button>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const CLOSED_DAYS = ['SUNDAY', 'PUBLIC_HOLIDAY', 'BLOCKED', 'SATURDAY_CLOSED']

function DeliveryMonth({ today, onOpen }) {
  const [month, setMonth] = useState(monthStart(today))
  const range = { from: month, to: monthEnd(month) }
  const list = useRemote(() => fetchDeliveries(range), `month-${month}`)
  const closures = useRemote(() => fetchAvailability(range).catch(() => null), `avail-${month}`)
  const closed = new Map((closures.data?.days ?? []).filter((d) => CLOSED_DAYS.includes(d.status)).map((d) => [d.date, d.label]))
  const byDate = new Map()
  for (const r of list.data?.rows ?? []) {
    const d = r.confirmedDate ?? r.requestedDate
    if (!byDate.has(d)) byDate.set(d, [])
    byDate.get(d).push(r)
  }
  return (
    <Card className="mt-4">
      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setMonth(addMonths(month, -1))}>← Previous</Button>
        <h2 className="text-2xl">{monthLabel(month)}</h2>
        <Button variant="ghost" size="sm" onClick={() => setMonth(addMonths(month, 1))}>Next →</Button>
      </div>
      {list.error && <Alert tone="error">{list.error.message}</Alert>}
      <div className="grid grid-cols-7 gap-1 text-caption">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="px-2 py-1 font-medium text-muted">{d}</div>)}
        {monthWeeks(month).flat().map((d, i) => (
          <div key={d ?? `x${i}`} className={`min-h-24 rounded-input border p-2 ${!d ? 'border-transparent' : closed.has(d) ? 'border-border bg-cream' : 'border-border bg-surface'} ${d === today ? 'ring-2 ring-rose' : ''}`}>
            {d && (
              <>
                <p className="font-medium">{dayOfMonth(d)}</p>
                {closed.has(d) && <p className="text-muted">{closed.get(d)}</p>}
                {(byDate.get(d) ?? []).map((r) => (
                  <button key={r.orderReference} type="button" onClick={() => onOpen(r.orderReference)}
                    className="mt-1 block w-full truncate rounded bg-rose-pale px-1 text-left text-rose hover:underline"
                    title={`${r.orderReference} · ${deliveryStatus(r.deliveryStatus).label}`}>
                    {r.orderReference.slice(-5)} · {deliveryStatus(r.deliveryStatus).label}
                  </button>
                ))}
              </>
            )}
          </div>
        ))}
      </div>
      <p className="mt-3 text-caption text-muted">Deliveries appear on their confirmed date (or the requested date until confirmed). Grey days are closed for delivery.</p>
    </Card>
  )
}
