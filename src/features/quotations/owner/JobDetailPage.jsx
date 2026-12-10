import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Button, Card, Dialog, Spinner, TextArea, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { getOwnerDesign } from '../../personalization/api/cartApi.js'
import OwnerDesignPanel from '../../personalization/owner/OwnerDesignPanel.jsx'
import { fetchJob, updateJob } from '../api/quotationApi.js'
import JobStatusBadge from '../components/JobStatusBadge.jsx'
import { DESIGN_LABEL, jobStatusOf, jobTypeLabel, moneyInput } from '../utils/quotationFormat.js'
import JobFormDialog from './JobFormDialog.jsx'

const ACTION_LABEL = { IN_PROGRESS: 'Start Job', COMPLETED: 'Mark Completed', CANCELLED: 'Cancel Job' }

function Row({ label, children }) {
  return <><dt className="text-muted">{label}</dt><dd className="text-right">{children}</dd></>
}

function DesignBlock({ designId }) {
  const [design, setDesign] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => { getOwnerDesign(designId).then(setDesign, setError) }, [designId])
  if (error) return <Alert tone="error">{error.message}</Alert>
  return design ? <OwnerDesignPanel design={design} onChange={setDesign} /> : <Spinner label="Loading design" />
}

/** A09 job details: status updates, design approval gate, costs (once) and status history. */
export default function JobDetailPage() {
  const { id } = useParams()
  const { data, error, reload } = useRemote(() => fetchJob(id), id)
  const [target, setTarget] = useState(null)
  const [note, setNote] = useState('')
  const [cost, setCost] = useState('')
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState(null)
  if (error) return <Alert tone="error">{error.status === 404 ? 'This job does not exist.' : error.message}</Alert>
  if (!data) return <Spinner label="Loading job" />
  const { job } = data

  const run = async (body) => {
    setBusy(true)
    setActionError(null)
    try {
      await updateJob(job.id, { ...body, version: job.version })
      setTarget(null)
      setNote('')
      setCost('')
      reload()
    } catch (e) {
      setActionError(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/owner/jobs" className="text-small text-rose">← Back to jobs</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-4xl">{job.reference}</h1>
          <JobStatusBadge status={job.displayStatus} />
          {job.overdue && <span className="text-small font-semibold text-danger">Overdue</span>}
        </div>
        <p className="text-small text-muted">{jobTypeLabel(job.jobType)} · {job.title}</p>
      </div>
      {actionError && <Alert tone="error">{actionError.message}</Alert>}
      {data.startBlockedReason && data.job.status === 'PENDING' && (
        <Alert tone="warning" title="Cannot start yet">{data.startBlockedReason}</Alert>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="text-2xl">Job</h2>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
              <Row label="Order"><Link className="text-rose" to={`/owner/orders/${encodeURIComponent(job.orderReference)}`}>{job.orderReference}</Link> ({data.orderStatus})</Row>
              <Row label="Item">{data.orderItemTitle ?? job.orderItemReference ?? 'Whole order'}</Row>
              <Row label="Provider">{job.internal ? 'Internal (AP Gift)' : job.provider ? `${job.provider.name}${job.provider.phone ? ` · ${job.provider.phone}` : ''}` : '—'}</Row>
              <Row label="Quantity">{job.quantity}</Row>
              <Row label="Due date">{formatDate(job.dueDate)}</Row>
              <Row label="Order delivery">{data.orderDeliveryDate ? formatDate(data.orderDeliveryDate) : 'Not set'}</Row>
              {data.printingDesignVersion != null && <Row label="Printed design">Version {data.printingDesignVersion}</Row>}
            </dl>
            {data.description && <p className="mt-3 whitespace-pre-line text-small">{data.description}</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              {data.allowedStatuses.map((s) => (
                <Button key={s} variant={s === 'CANCELLED' ? 'secondary' : 'primary'} size="sm"
                  disabled={s === 'IN_PROGRESS' && !!data.startBlockedReason} onClick={() => setTarget(s)}>
                  {ACTION_LABEL[s] ?? jobStatusOf(s).label}
                </Button>
              ))}
              {!['COMPLETED', 'CANCELLED'].includes(job.status) && <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Edit Job</Button>}
              <Link to={`/owner/orders/${encodeURIComponent(job.orderReference)}/quotation`} className="inline-flex h-9 items-center px-2 text-button text-rose">Quotation</Link>
            </div>
          </Card>
          {job.design && (
            <Card>
              <h2 className="text-2xl">Mug design approval</h2>
              <p className="mt-1 text-small text-muted">
                {DESIGN_LABEL[job.design.status] ?? job.design.status}
                {job.design.approvedVersion ? ` · approved version ${job.design.approvedVersion}` : ''}
                {job.design.currentVersion ? ` · current version ${job.design.currentVersion}` : ''}
              </p>
              {job.designApprovalRequired && <p className="text-small text-muted">Printing starts only when the customer has approved the current design version.</p>}
              <DesignBlock designId={job.design.designId} />
            </Card>
          )}
          <Card>
            <h2 className="text-2xl">Status history</h2>
            <ol className="mt-3 flex flex-col gap-2 text-small">
              {data.history.map((h, i) => (
                <li key={i} className="border-l-2 border-border pl-3">
                  <p className="font-semibold">{h.fromStatus ? `${jobStatusOf(h.fromStatus).label} → ` : ''}{jobStatusOf(h.toStatus).label}</p>
                  <p className="text-caption text-muted">{formatDate(h.createdAt)}{h.note ? ` · ${h.note}` : ''}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <Card>
          <h2 className="text-2xl">Costs</h2>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
            <Row label="Estimated">{job.estimatedCost != null ? formatMoney(job.estimatedCost) : '—'}</Row>
            <Row label="Actual">{job.actualCost != null ? formatMoney(job.actualCost) : 'Not recorded'}</Row>
          </dl>
          {job.actualCost == null && job.status !== 'CANCELLED' ? (
            <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); run({ actualCost: moneyInput(cost) }) }}>
              <TextField label="Actual cost (LKR)" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} hint="Can be recorded once. Used by Payments and Costing (Module 7)." />
              <Button type="submit" size="sm" disabled={busy || !cost.trim()}>Record Actual Cost</Button>
            </form>
          ) : data.actualCostRecordedAt && <p className="mt-2 text-caption text-muted">Recorded {formatDate(data.actualCostRecordedAt)}. Ask the developer team to correct a wrong cost.</p>}
        </Card>
      </div>

      <Dialog open={target != null} onClose={() => setTarget(null)} title={target ? `${ACTION_LABEL[target] ?? target}?` : ''}>
        <TextArea label="Note (optional)" rows={3} className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setTarget(null)}>Back</Button>
          <Button disabled={busy} onClick={() => run({ status: target, note: note.trim() || undefined })}>Confirm</Button>
        </div>
      </Dialog>
      <JobFormDialog open={editing} job={data} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); reload() }} />
    </div>
  )
}
