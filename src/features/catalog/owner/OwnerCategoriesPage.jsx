import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Dialog, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { fieldErrorMap } from '../../accounts/utils/errors.js'
import { createCategory, deleteCategoryImage, fetchAdminCategories, updateCategory, uploadCategoryImage } from '../api/catalogApi.js'
import { categoryIllustration } from '../../../assets/illustrations/index.js'
import ProductImage from '../components/ProductImage.jsx'
import { useRemote } from '../hooks/useRemote.js'
import OwnerHeader from './OwnerHeader.jsx'

const blank = { name: '', description: '', displayOrder: 0, active: true }

/** Category management (A06 "Manage Categories"). Categories are deactivated, never deleted. */
export default function OwnerCategoriesPage() {
  const { data, error, reload } = useRemote(fetchAdminCategories, 'admin-categories')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(blank)
  const [state, setState] = useState({ busy: false, error: null, fieldErrors: {} })
  const [page, setPage] = useState(0)
  const pageSize = 10
  const totalPages = data ? Math.ceil(data.length / pageSize) : 0
  const pagedData = data?.slice(page * pageSize, (page + 1) * pageSize) ?? []

  const open = (category) => {
    setEditing(category ?? 'new')
    setForm(category ? { name: category.name, description: category.description ?? '', displayOrder: category.displayOrder, active: category.active } : { ...blank, displayOrder: (data?.length ?? 0) + 1 })
    setState({ busy: false, error: null, fieldErrors: {} })
  }

  async function run(task, close = false) {
    setState({ busy: true, error: null, fieldErrors: {} })
    try {
      await task()
      setState({ busy: false, error: null, fieldErrors: {} })
      if (close) setEditing(null)
      reload()
    } catch (error) {
      setState({ busy: false, error, fieldErrors: fieldErrorMap(error) })
    }
  }

  const save = (event) => {
    event.preventDefault()
    const body = { ...form, displayOrder: Number(form.displayOrder) || 0 }
    run(() => (editing === 'new' ? createCategory(body) : updateCategory(editing.id, { ...body, version: editing.version })), true)
  }

  return (
    <div>
      <Link to="/owner/products" className="text-small text-muted hover:text-rose">← Products and Categories</Link>
      <OwnerHeader eyebrow="Workspace / Catalog" title="Categories" intro="Group products the way customers browse. Inactive categories and their products are hidden from the website."
        actions={<Button onClick={() => open(null)}>Add Category</Button>} />
      {error && <Alert tone="error">{error.message}</Alert>}
      {!data && !error && <Spinner label="Loading categories" />}
      {state.error && !editing && <Alert tone="error" className="mb-4">{state.error.message}</Alert>}
      {data && (
        <div className="overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[44rem] text-left text-small">
            <thead className="bg-rose-pale">
              <tr>{['Image', 'Category', 'Order', 'Active products', 'Status', 'Actions'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedData.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3"><ProductImage image={c.imageUrl ? { url: c.imageUrl } : null} alt={c.name} fallbackSrc={categoryIllustration(c.slug)} className="size-10 rounded-md" /></td>
                  <td className="px-4 py-3"><span className="font-medium">{c.name}</span><span className="block text-caption text-muted">{c.description}</span></td>
                  <td className="px-4 py-3">{c.displayOrder}</td>
                  <td className="px-4 py-3">{c.activeProductCount} of {c.productCount}</td>
                  <td className="px-4 py-3"><StatusBadge tone={c.active ? 'success' : 'neutral'}>{c.active ? 'Active' : 'Inactive'}</StatusBadge></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-3">
                      <button type="button" className="text-muted hover:text-rose" onClick={() => open(c)}>Edit</button>
                      <button type="button" className="text-muted hover:text-rose" disabled={state.busy}
                        onClick={() => run(() => updateCategory(c.id, { name: c.name, description: c.description, displayOrder: c.displayOrder, active: !c.active, version: c.version }))}>
                        {c.active ? 'Deactivate' : 'Activate'}
                      </button>
                      <label className="cursor-pointer text-muted hover:text-rose">
                        {c.imageUrl ? 'Replace image' : 'Add image'}
                        <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            e.target.value = ''
                            if (file) run(() => uploadCategoryImage(c.id, file))
                          }} />
                      </label>
                      {c.imageUrl && <button type="button" className="text-muted hover:text-danger" onClick={() => run(() => deleteCategoryImage(c.id))}>Remove image</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data && totalPages > 1 && (
        <div className="mt-4 flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add category' : 'Edit category'}>
        <form onSubmit={save} className="flex flex-col gap-4">
          {state.error && <Alert tone="error">{state.error.message}</Alert>}
          <TextField label="Name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={state.fieldErrors.name} />
          <TextArea label="Description" rows={3} maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <TextField label="Display order" type="number" min={0} max={1000} value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: e.target.value })} />
          <label className="flex items-center gap-2 text-small">
            <input type="checkbox" className="accent-rose" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Visible on the website
          </label>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" loading={state.busy}>Save</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
