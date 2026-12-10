import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, SelectField, TextArea, TextField } from '../../../components/ui'
import { fieldErrorMap } from '../../accounts/utils/errors.js'
import { fetchOwnerOrder } from '../../orders'
import { createJob, fetchProviders, updateJob } from '../api/quotationApi.js'
import { JOB_TYPES, serviceTypeLabel } from '../utils/quotationFormat.js'

const PROVIDER_TYPES = { MUG_PRINTING: 'MUG_PRINTING', CAKE_PREPARATION: 'CAKE_PREPARATION', FLOWER_PREPARATION: 'FLOWER_PREPARATION' }
const REQUIRED = ['MUG_PRINTING', 'CAKE_PREPARATION']

const empty = (orderReference = '') => ({ orderReference, orderItemReference: '', jobType: 'MUG_PRINTING', title: '', description: '', providerId: '', quantity: '1', dueDate: '', estimatedCost: '', note: '' })

/** Create or edit a job (A09). Editing never changes the order, item or job type. */
export default function JobFormDialog({ open, job, defaultOrder, onClose, onSaved }) {
  const [form, setForm] = useState(empty(defaultOrder))
  const [items, setItems] = useState([])
  const [providers, setProviders] = useState([])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [lastOpen, setLastOpen] = useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setError(null)
      setForm(job ? {
        orderReference: job.job.orderReference, orderItemReference: job.job.orderItemReference ?? '', jobType: job.job.jobType,
        title: job.job.title, description: job.description ?? '', providerId: job.job.provider?.id ?? '', quantity: String(job.job.quantity),
        dueDate: job.job.dueDate, estimatedCost: job.job.estimatedCost ?? '', note: '',
      } : empty(defaultOrder))
    }
  }
  useEffect(() => {
    if (open) fetchProviders({ active: true }).then(setProviders, () => setProviders([]))
  }, [open])
  const orderRef = form.orderReference.trim()
  useEffect(() => {
    if (!open || job || !/^APG-\d{4}-\d{5}$/.test(orderRef)) return undefined
    let active = true
    fetchOwnerOrder(orderRef).then((d) => active && setItems(d.order.items), () => active && setItems([]))
    return () => { active = false }
  }, [open, job, orderRef])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const errors = fieldErrorMap(error)
  const wanted = PROVIDER_TYPES[form.jobType]
  const providerOptions = [
    { value: '', label: form.jobType === 'MUG_DESIGN' ? 'AP Gift · Internal' : REQUIRED.includes(form.jobType) ? 'Choose a provider' : 'AP Gift · Internal' },
    ...providers.filter((p) => !wanted || p.serviceType === wanted || p.serviceType === 'OTHER')
      .map((p) => ({ value: String(p.id), label: `${p.name} (${serviceTypeLabel(p.serviceType)})` })),
  ]

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const common = {
        title: form.title.trim() || null,
        description: form.description.trim() || null,
        quantity: Number(form.quantity || 1),
        dueDate: form.dueDate || null,
        estimatedCost: form.estimatedCost === '' ? null : String(form.estimatedCost),
      }
      const saved = job
        ? await updateJob(job.job.id, { ...common, title: common.title ?? job.job.title, providerId: form.providerId ? Number(form.providerId) : null, internal: !form.providerId, version: job.job.version })
        : await createJob({ ...common, orderReference: orderRef, orderItemReference: form.orderItemReference || null, jobType: form.jobType, providerId: form.providerId ? Number(form.providerId) : null, note: form.note.trim() || null })
      onSaved(saved)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={job ? `Edit ${job.job.reference}` : 'Create job'}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        {error && <Alert tone="error">{error.message}</Alert>}
        {!job && (
          <>
            <TextField label="Order reference" required placeholder="APG-2026-00126" value={form.orderReference} error={errors.orderReference} onChange={(e) => set({ orderReference: e.target.value })} />
            <SelectField label="Job type" value={form.jobType} onChange={(e) => set({ jobType: e.target.value, providerId: '' })} options={JOB_TYPES.map((t) => ({ value: t.value, label: `${t.label} · ${t.hint}` }))} />
            <SelectField label="Order item" value={form.orderItemReference} onChange={(e) => set({ orderItemReference: e.target.value })}
              options={[{ value: '', label: items.length ? 'Whole order' : 'Enter a valid order reference first' }, ...items.map((i) => ({ value: i.itemReference, label: `${i.title} × ${i.quantity}${i.designRequired ? ' · design approval' : ''}` }))]} />
            {form.jobType === 'MUG_PRINTING' && <p className="text-caption text-muted">Printing needs the personalized item, so its design approval can be checked before work starts.</p>}
          </>
        )}
        <TextField label="Title (optional)" maxLength={200} value={form.title} onChange={(e) => set({ title: e.target.value })} />
        <SelectField label="Assigned provider" value={String(form.providerId)} disabled={form.jobType === 'MUG_DESIGN'} onChange={(e) => set({ providerId: e.target.value })} options={providerOptions} />
        <div className="grid gap-3 sm:grid-cols-3">
          <TextField label="Quantity" type="number" min="1" max="999" value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} />
          <TextField label="Due date" type="date" required value={form.dueDate} error={errors.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
          <TextField label="Estimated cost (LKR)" type="number" min="0" step="0.01" value={form.estimatedCost} onChange={(e) => set({ estimatedCost: e.target.value })} />
        </div>
        <TextArea label="Instructions for the job" rows={3} maxLength={1000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
        {!job && <TextField label="History note (optional)" maxLength={500} value={form.note} onChange={(e) => set({ note: e.target.value })} />}
        <div className="mt-2 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}>{job ? 'Save Job' : 'Create Job'}</Button>
        </div>
      </form>
    </Dialog>
  )
}
