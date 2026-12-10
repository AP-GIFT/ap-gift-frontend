import { useState } from 'react'
import { Alert, Button, Card, Dialog, EmptyState, StatusBadge, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { isSriLankanPhone } from '../../../utils/phone.js'
import { createCourier, fetchCouriers, updateCourier } from '../api/deliveryOpsApi.js'

const EMPTY = { name: '', contactPhone: '', trackingUrl: '', notes: '', active: true }

/** A14 Delivery Settings: courier services the owner hands parcels to. Updates are recorded manually. */
export default function CouriersPanel() {
  const couriers = useRemote(fetchCouriers, 'couriers')
  const [editing, setEditing] = useState(null)
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl">Courier services</h2>
          <p className="text-small text-muted">Couriers you hand parcels to. No courier system is connected; you record updates by hand.</p>
        </div>
        <Button size="sm" onClick={() => setEditing(EMPTY)}>Add Courier</Button>
      </div>
      {couriers.error && <Alert tone="error">{couriers.error.message}</Alert>}
      {couriers.data?.length === 0 && <EmptyState title="No couriers yet" description="Add the courier services you use (for example your usual courier or the shop's own delivery)." />}
      {couriers.data?.length > 0 && (
        <ul className="flex flex-col divide-y divide-border">
          {couriers.data.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-small">
              <div>
                <p className="font-medium">{c.name} {!c.active && <StatusBadge>Inactive</StatusBadge>}</p>
                <p className="text-caption text-muted">{[c.contactPhone, c.trackingUrl ? 'Tracking link set' : null, c.notes].filter(Boolean).join(' · ') || 'No details'}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setEditing(c)}>Edit</Button>
            </li>
          ))}
        </ul>
      )}
      {editing && <CourierDialog courier={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); couriers.reload() }} />}
    </Card>
  )
}

function CourierDialog({ courier, onClose, onSaved }) {
  const [form, setForm] = useState({ ...EMPTY, ...courier, contactPhone: courier.contactPhone ?? '', trackingUrl: courier.trackingUrl ?? '', notes: courier.notes ?? '' })
  const [state, setState] = useState({ busy: false, error: null })
  const [phoneError, setPhoneError] = useState('')
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  async function save(event) {
    event.preventDefault()
    if (form.contactPhone.trim() && !isSriLankanPhone(form.contactPhone)) {
      setPhoneError('Use 07XXXXXXXX or +947XXXXXXXX.')
      return
    }
    setPhoneError('')
    setState({ busy: true, error: null })
    const body = { name: form.name, contactPhone: form.contactPhone || null, trackingUrl: form.trackingUrl || null, notes: form.notes || null, active: form.active }
    try {
      if (courier.id) await updateCourier(courier.id, body)
      else await createCourier(body)
      onSaved()
    } catch (error) {
      setState({ busy: false, error })
    }
  }
  return (
    <Dialog open onClose={onClose} title={courier.id ? 'Edit courier' : 'Add courier'}>
      <form className="flex flex-col gap-3" onSubmit={save}>
        <TextField label="Courier name" required maxLength={80} value={form.name} onChange={set('name')} />
        <TextField label="Contact phone (optional)" type="tel" placeholder="077 123 4567" hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.contactPhone} onChange={set('contactPhone')} error={phoneError} />
        <TextField label="Tracking link (optional)" hint="https://… with {reference} where the tracking reference goes" placeholder="https://courier.lk/track?id={reference}" value={form.trackingUrl} onChange={set('trackingUrl')} />
        <TextField label="Notes (optional)" maxLength={300} value={form.notes} onChange={set('notes')} />
        <label className="flex items-center gap-2 text-small"><input type="checkbox" checked={form.active} onChange={set('active')} /> Active</label>
        {state.error && <Alert tone="error">{state.error.message}</Alert>}
        <div className="flex gap-3">
          <Button type="submit" loading={state.busy} disabled={!form.name.trim()}>Save</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  )
}
