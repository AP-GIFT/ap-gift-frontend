import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Dialog, EmptyState, SelectField, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { createPolicy, deletePolicy, fetchPolicies, updatePolicy } from '../api/businessApi.js'
import { invalidateBusinessInfo } from '../hooks/useBusinessInfo.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'

const NEW_POLICY = { slug: '', category: 'POLICY', title: '', content: '', displayOrder: 0, published: false }
const CATEGORY_OPTIONS = [
  { value: 'POLICY', label: 'Store policy' },
  { value: 'FAQ', label: 'FAQ' },
]

function slugify(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)
}

/** A14 Store Policies tab: owner CRUD for policies and FAQs shown on the Contact and Policies page. */
export default function PoliciesManager() {
  const [state, setState] = useState({ loading: true, items: [], error: null })
  const [editing, setEditing] = useState(null)
  const [removing, setRemoving] = useState(null)
  const [notice, setNotice] = useState(null)
  const [page, setPage] = useState(0)
  const pageSize = 10
  const totalPages = Math.ceil(state.items.length / pageSize)
  const pagedItems = state.items.slice(page * pageSize, (page + 1) * pageSize)

  const load = useCallback(
    () =>
      fetchPolicies()
        .then((items) => setState({ loading: false, items, error: null }))
        .catch((error) => setState({ loading: false, items: [], error })),
    [],
  )

  useEffect(() => {
    load()
  }, [load])

  async function afterChange(message) {
    invalidateBusinessInfo()
    setEditing(null)
    setNotice(message)
    await load()
  }

  async function confirmDelete() {
    const target = removing
    setRemoving(null)
    try {
      await deletePolicy(target.id)
      await afterChange(`"${target.title}" deleted.`)
    } catch (error) {
      setState((s) => ({ ...s, error }))
    }
  }

  if (state.loading) return <Spinner label="Loading policies" />
  if (editing) {
    return <PolicyEditor initial={editing} onCancel={() => setEditing(null)} onSaved={afterChange} />
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-small text-muted">Only published entries appear on the Contact and Policies page.</p>
        <Button onClick={() => { setNotice(null); setEditing(NEW_POLICY) }}>Add Policy or FAQ</Button>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
      {state.items.length === 0 ? (
        <EmptyState title="No policies yet" description="Add your delivery, privacy and returns policies." />
      ) : (
        <div className="overflow-x-auto rounded-card border border-border">
          <table className="w-full min-w-[560px] text-left text-small">
            <thead className="bg-cream text-caption uppercase tracking-wide text-muted">
              <tr>
                <th className="p-3">Title</th>
                <th className="p-3">Type</th>
                <th className="p-3">Status</th>
                <th className="p-3">Updated</th>
                <th className="p-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {pagedItems.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="p-3 text-ink">{p.title}<span className="block text-caption text-muted">/{p.slug}</span></td>
                  <td className="p-3">{p.category === 'FAQ' ? 'FAQ' : 'Policy'}</td>
                  <td className="p-3"><StatusBadge tone={p.published ? 'success' : 'neutral'}>{p.published ? 'Published' : 'Draft'}</StatusBadge></td>
                  <td className="p-3 text-muted">{new Date(p.updatedAt).toLocaleDateString()}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="secondary" onClick={() => { setNotice(null); setEditing(p) }}>Edit</Button>
                      <Button size="sm" variant="ghost" className="text-danger" onClick={() => setRemoving(p)}>Delete</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      <Dialog open={Boolean(removing)} onClose={() => setRemoving(null)} title="Delete this entry?">
        <p className="text-body text-muted">"{removing?.title}" will be removed from the store. This cannot be undone.</p>
        <div className="mt-6 flex gap-3">
          <Button variant="danger" onClick={confirmDelete}>Delete</Button>
          <Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button>
        </div>
      </Dialog>
    </div>
  )
}

function PolicyEditor({ initial, onCancel, onSaved }) {
  const isNew = !initial.id
  const [form, setForm] = useState(initial)
  const [slugTouched, setSlugTouched] = useState(!isNew)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: false, error: null })

  function setTitle(event) {
    const title = event.target.value
    setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }))
  }

  async function submit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.title.trim()) nextErrors.title = 'Enter a title.'
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) nextErrors.slug = 'Use lower-case letters, digits and hyphens.'
    if (!form.content.trim()) nextErrors.content = 'Enter the text customers will read.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setStatus({ saving: true, error: null })
    const body = {
      slug: form.slug,
      category: form.category,
      title: form.title.trim(),
      content: form.content.trim(),
      displayOrder: Number(form.displayOrder) || 0,
      published: form.published,
      version: initial.version ?? null,
    }
    try {
      if (isNew) await createPolicy(body)
      else await updatePolicy(initial.id, body)
      await onSaved(`"${body.title}" saved${body.published ? ' and published' : ' as a draft'}.`)
    } catch (error) {
      setErrors(fieldErrorMap(error))
      setStatus({ saving: false, error })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4 md:grid-cols-2">
      <h3 className="text-2xl md:col-span-2">{isNew ? 'New Policy or FAQ' : `Edit ${initial.title}`}</h3>
      {status.error && <Alert tone="error" className="md:col-span-2">{errorMessage(status.error)}</Alert>}
      <TextField label="Title" value={form.title} onChange={setTitle} error={errors.title} required maxLength={150} />
      <TextField label="Link name" hint="Used in the page address, for example delivery-policy" value={form.slug}
        onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value }) }} error={errors.slug} required />
      <SelectField label="Type" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} options={CATEGORY_OPTIONS} />
      <TextField label="Display order" type="number" min={0} max={10000} value={form.displayOrder}
        onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} error={errors.displayOrder} />
      <TextArea className="md:col-span-2" label="Content" rows={10} maxLength={20000} value={form.content}
        onChange={(e) => setForm({ ...form, content: e.target.value })} error={errors.content} required />
      <label className="flex items-center gap-2 text-small md:col-span-2">
        <input type="checkbox" className="h-4 w-4 accent-rose" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
        Published (visible to customers)
      </label>
      <div className="flex gap-3 md:col-span-2">
        <Button type="submit" loading={status.saving}>Save</Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={status.saving}>Cancel</Button>
      </div>
    </form>
  )
}
