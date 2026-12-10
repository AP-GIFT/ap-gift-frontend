import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Card, Dialog, EmptyState, SelectField, Spinner, TextArea, TextField } from '../../../components/ui'
import { isSriLankanPhone, isValidEmail } from '../../../utils/phone.js'
import { useRemote } from '../../../hooks/useRemote.js'
import { fieldErrorMap } from '../../accounts/utils/errors.js'
import { createProvider, fetchProviders, updateProvider } from '../api/quotationApi.js'
import { SERVICE_TYPES, serviceTypeLabel } from '../utils/quotationFormat.js'

const empty = { name: '', serviceType: 'MUG_PRINTING', contactPerson: '', phone: '', email: '', address: '', defaultLeadDays: '2', notes: '', active: true }

function ProviderDialog({ provider, onClose, onSaved }) {
  const [form, setForm] = useState(provider ? { ...empty, ...provider, defaultLeadDays: String(provider.defaultLeadDays) } : empty)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})
  const errors = { ...fieldErrorMap(error), ...validationErrors }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const submit = async (e) => {
    e.preventDefault()
    const validation = {}
    if (form.phone?.trim() && !isSriLankanPhone(form.phone)) validation.phone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
    if (form.email?.trim() && !isValidEmail(form.email)) validation.email = 'Enter a valid email address.'
    setValidationErrors(validation)
    if (Object.keys(validation).length) return
    setBusy(true)
    setError(null)
    const body = {
      name: form.name.trim(), serviceType: form.serviceType, contactPerson: form.contactPerson || null, phone: form.phone || null,
      email: form.email || null, address: form.address || null, defaultLeadDays: Number(form.defaultLeadDays || 0), notes: form.notes || null,
      active: form.active, version: provider?.version,
    }
    try {
      await (provider ? updateProvider(provider.id, body) : createProvider(body))
      onSaved()
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onClose={onClose} title={provider ? 'Edit provider' : 'Add provider'}>
      <form className="mt-3 flex flex-col gap-3" onSubmit={submit}>
        {error && !Object.keys(errors).length && <Alert tone="error">{error.message}</Alert>}
        <TextField label="Name" required value={form.name} onChange={set('name')} error={errors.name} />
        <SelectField label="Service" value={form.serviceType} onChange={set('serviceType')} options={SERVICE_TYPES} />
        <TextField label="Contact person" value={form.contactPerson ?? ''} onChange={set('contactPerson')} />
        <TextField label="Phone" type="tel" placeholder="077 123 4567" hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.phone ?? ''} onChange={set('phone')} error={errors.phone} />
        <TextField label="Email" type="email" value={form.email ?? ''} onChange={set('email')} error={errors.email} />
        <TextField label="Address" value={form.address ?? ''} onChange={set('address')} />
        <TextField label="Usual lead time (days)" inputMode="numeric" value={form.defaultLeadDays} onChange={set('defaultLeadDays')} error={errors.defaultLeadDays} />
        <TextArea label="Notes" rows={2} value={form.notes ?? ''} onChange={set('notes')} />
        <label className="flex items-center gap-2 text-small"><input type="checkbox" checked={form.active} onChange={set('active')} /> Active (can receive new jobs)</label>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>Save</Button>
        </div>
      </form>
    </Dialog>
  )
}

/** Service providers for outsourced work (mug printing, cakes, flowers). Providers have no accounts or portal. */
export default function ServiceProvidersPage() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [editing, setEditing] = useState(null)
  const [page, setPage] = useState(0)
  const pageSize = 10
  const totalPages = list.data ? Math.ceil(list.data.length / pageSize) : 0
  const pagedProviders = list.data?.slice(page * pageSize, (page + 1) * pageSize) ?? []
  const list = useRemote(() => fetchProviders({ q, type }), `${q}|${type}`)
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link to="/owner/jobs" className="text-small text-rose">← Back to jobs</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-4xl">Service Providers</h1>
          <Button onClick={() => setEditing({})}>Add Provider</Button>
        </div>
        <p className="text-small text-muted">Outside printers, bakers and florists. They are contacted directly; they do not sign in.</p>
      </div>
      <Card className="grid gap-3 md:grid-cols-2">
        <TextField label="Search" value={q} onChange={(e) => { setPage(0); setQ(e.target.value) }} placeholder="Name, contact or phone" />
        <SelectField label="Service" value={type} onChange={(e) => { setPage(0); setType(e.target.value) }} options={[{ value: '', label: 'All services' }, ...SERVICE_TYPES]} />
      </Card>
      {list.error && <Alert tone="error">{list.error.message}</Alert>}
      {!list.data && <Spinner label="Loading providers" />}
      {list.data?.length === 0 && <EmptyState title="No providers yet" description="Add the printers and bakers you work with." />}
      {list.data?.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-small">
            <thead className="text-muted"><tr><th className="py-2">Name</th><th>Service</th><th>Contact</th><th>Lead time</th><th>Open jobs</th><th>Status</th><th /></tr></thead>
            <tbody className="divide-y divide-border">
              {pagedProviders.map((p) => (
                <tr key={p.id}>
                  <td className="py-2 font-semibold">{p.name}</td>
                  <td>{serviceTypeLabel(p.serviceType)}</td>
                  <td>{[p.contactPerson, p.phone].filter(Boolean).join(' · ') || '—'}</td>
                  <td>{p.defaultLeadDays} days</td>
                  <td>{p.openJobs}</td>
                  <td>{p.active ? 'Active' : 'Inactive'}</td>
                  <td><Button size="sm" variant="ghost" onClick={() => setEditing(p)}>Edit</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      {totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {editing && <ProviderDialog provider={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload() }} />}
    </div>
  )
}
