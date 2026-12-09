import { useState } from 'react'
import { Alert, Button, Dialog, TextField } from '../../../components/ui'
import { createDeliveryArea, updateDeliveryArea } from '../api/deliveryApi.js'

const EMPTY = { name: '', district: '', town: '', deliveryCharge: '', cakeDeliveryAllowed: false, extraLeadWorkingDays: '0', active: true, notes: '' }

/** Add or edit an owner-approved delivery area and its configured charge. */
export default function AreaFormDialog({ area, open, onClose, onSaved }) {
  const [form, setForm] = useState(() => (area ? {
    ...EMPTY,
    ...area,
    town: area.town ?? '',
    notes: area.notes ?? '',
    extraLeadWorkingDays: String(area.extraLeadWorkingDays),
  } : EMPTY))
  const [state, setState] = useState({ saving: false, error: null })
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const fieldError = (name) => state.error?.fieldErrors?.find((f) => f.field === name)?.message

  async function submit(event) {
    event.preventDefault()
    setState({ saving: true, error: null })
    const body = {
      name: form.name.trim(),
      district: form.district.trim(),
      town: form.town.trim() || null,
      deliveryCharge: form.deliveryCharge,
      cakeDeliveryAllowed: form.cakeDeliveryAllowed,
      extraLeadWorkingDays: Number(form.extraLeadWorkingDays || 0),
      active: form.active,
      notes: form.notes.trim() || null,
      version: area?.version,
    }
    try {
      const saved = area ? await updateDeliveryArea(area.id, body) : await createDeliveryArea(body)
      onSaved(saved)
    } catch (error) {
      setState({ saving: false, error })
    }
  }

  return (
    <Dialog open={open} onClose={onClose} title={area ? 'Edit Delivery Area' : 'Add Delivery Area'}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {state.error && !state.error.fieldErrors?.length && <Alert tone="error">{state.error.message}</Alert>}
        <TextField label="Area name" required maxLength={120} value={form.name} onChange={set('name')} error={fieldError('name')}
          hint="Shown to customers, e.g. the town or neighbourhood." />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="District" required maxLength={60} value={form.district} onChange={set('district')} error={fieldError('district')} />
          <TextField label="Town" maxLength={80} value={form.town} onChange={set('town')} error={fieldError('town')} hint="Leave empty to cover the whole district." />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Delivery charge (LKR)" required inputMode="decimal" value={form.deliveryCharge} onChange={set('deliveryCharge')}
            error={fieldError('deliveryCharge')} hint="Your approved rate. Enter 0 only for free delivery." />
          <TextField label="Extra working days" type="number" min={0} max={30} value={form.extraLeadWorkingDays} onChange={set('extraLeadWorkingDays')}
            error={fieldError('extraLeadWorkingDays')} hint="Added to the lead time for distant areas." />
        </div>
        <label className="flex items-start gap-3 text-small">
          <input type="checkbox" className="mt-1 accent-rose" checked={form.cakeDeliveryAllowed} onChange={set('cakeDeliveryAllowed')} />
          <span><span className="text-label text-ink">Approved nearby area for customized cakes</span><br /><span className="text-muted">Cakes can only be delivered to areas with this ticked.</span></span>
        </label>
        <label className="flex items-center gap-3 text-small">
          <input type="checkbox" className="accent-rose" checked={form.active} onChange={set('active')} />
          <span className="text-label text-ink">Active (offered at checkout)</span>
        </label>
        <TextField label="Notes" maxLength={300} value={form.notes} onChange={set('notes')} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={state.saving}>Save Area</Button>
        </div>
      </form>
    </Dialog>
  )
}
