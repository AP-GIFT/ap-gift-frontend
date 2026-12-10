import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, Card, EmptyState, SelectField, Spinner, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { fetchJobs } from '../api/quotationApi.js'
import JobStatusBadge from '../components/JobStatusBadge.jsx'
import { JOB_STATUS_FILTERS, JOB_TYPES, jobTypeLabel } from '../utils/quotationFormat.js'
import JobFormDialog from './JobFormDialog.jsx'

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-card border border-border bg-surface p-4">
      <p className="text-small text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl">{value}</p>
      <p className="text-caption text-muted">{hint}</p>
    </div>
  )
}

function costText(job) {
  if (job.status === 'CANCELLED' && job.actualCost == null) return '—'
  if (job.actualCost != null) return `${formatMoney(job.actualCost)} actual`
  return job.estimatedCost != null ? `${formatMoney(job.estimatedCost)} est.` : '—'
}

/** A09 Customization and Outsourced Jobs (50:12320). */
export default function OwnerJobsPage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const q = params.get('q') ?? ''
  const type = params.get('type') ?? ''
  const status = params.get('status') ?? ''
  const dueDate = params.get('due') ?? ''
  const order = params.get('order') ?? ''
  const page = Number(params.get('page') ?? 0)
  const jobs = useRemote(() => fetchJobs({ q, type, status, dueDate, orderReference: order, page, size: 20 }), params.toString())
  const setParam = (patch) => {
    const next = new URLSearchParams(params)
    Object.entries({ ...patch, page: patch.page ?? '' }).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    setParams(next)
  }
  const data = jobs.data

  return (
    <div>
      <p className="text-caption font-semibold uppercase text-rose">Workspace / Production</p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl md:text-5xl">Customization and Outsourced Jobs</h1>
          <p className="text-small text-muted">Track internal preparation, outsourced work and customer design approvals.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/owner/jobs/providers" className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Manage Providers</Link>
          <Button onClick={() => setCreating(true)}>Create Job</Button>
        </div>
      </div>

      {data && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Pending Jobs" value={data.summary.pending} hint="Scheduled or waiting to start" />
          <Stat label="Awaiting Design Approval" value={data.summary.awaitingDesignApproval} hint="Customer response needed" />
          <Stat label="In Progress" value={data.summary.inProgress} hint="Currently being prepared" />
          <Stat label="Overdue Jobs" value={data.summary.overdue} hint="Open and past due" />
        </div>
      )}

      <Card className="mt-6">
        <form className="grid gap-3 md:grid-cols-[1fr_200px_200px_170px]" onSubmit={(e) => { e.preventDefault(); setParam({ q: new FormData(e.currentTarget).get('q') }) }}>
          <TextField label="Search jobs" name="q" defaultValue={q} placeholder="Job, order, product or provider" />
          <SelectField label="Job type" value={type} onChange={(e) => setParam({ type: e.target.value })} options={[{ value: '', label: 'All job types' }, ...JOB_TYPES.map((t) => ({ value: t.value, label: t.label }))]} />
          <SelectField label="Job status" value={status} onChange={(e) => setParam({ status: e.target.value })} options={JOB_STATUS_FILTERS} />
          <TextField label="Due date" type="date" value={dueDate} onChange={(e) => setParam({ due: e.target.value })} />
        </form>
        {order && <p className="mt-3 text-small">Showing jobs for {order} · <button type="button" className="text-rose" onClick={() => setParam({ order: '' })}>Show all</button></p>}
      </Card>

      {jobs.error && <Alert tone="error" className="mt-4">{jobs.error.message}</Alert>}
      {!data ? <Spinner label="Loading jobs" /> : data.content.length === 0 ? (
        <EmptyState className="mt-6" title={q || type || status || dueDate || order ? 'No jobs match these filters' : 'No jobs yet'}
          description="Create a job for mug printing, cake preparation or other customization work." />
      ) : (
        <div className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[960px] text-small">
            <thead className="bg-rose-pale text-left">
              <tr>
                {['Job Reference', 'Order Reference', 'Product or Service', 'Assigned Provider', 'Due Date', 'Service Cost', 'Job Status', 'Actions'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.content.map((j) => (
                <tr key={j.id} className={j.overdue ? 'bg-cream' : undefined}>
                  <td className="px-4 py-3 font-semibold">{j.reference}</td>
                  <td className="px-4 py-3"><Link to={`/owner/orders/${j.orderReference}`} className="text-rose">{j.orderReference}</Link></td>
                  <td className="px-4 py-3">{jobTypeLabel(j.jobType)}<span className="block text-caption text-muted">{j.title}</span></td>
                  <td className="px-4 py-3">{j.provider ? j.provider.name : 'AP Gift · Internal'}</td>
                  <td className="px-4 py-3">{formatDate(j.dueDate)}{j.overdue && <span className="mt-1 block w-fit rounded-full bg-rose-pale px-2 text-caption text-rose">Overdue</span>}</td>
                  <td className="px-4 py-3">{costText(j)}</td>
                  <td className="px-4 py-3"><JobStatusBadge status={j.displayStatus} /></td>
                  <td className="px-4 py-3"><button type="button" className="font-semibold text-rose" onClick={() => navigate(`/owner/jobs/${j.id}`)}>View Details</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && data.totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setParam({ page: String(page - 1) })}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= data.totalPages} onClick={() => setParam({ page: String(page + 1) })}>Next</Button>
        </div>
      )}

      <div className="mt-6 rounded-card bg-cream p-5">
        <p className="font-semibold">Printing approval is mandatory</p>
        <p className="mt-1 text-small">AP Gift prepares mug artwork internally. Printing and cake preparation are outsourced; bouquets may be prepared in-house. Printing remains blocked until the current design is approved and the order is confirmed.</p>
      </div>

      <JobFormDialog open={creating} defaultOrder={order} onClose={() => setCreating(false)}
        onSaved={(saved) => { setCreating(false); navigate(`/owner/jobs/${saved.job.id}`) }} />
    </div>
  )
}
