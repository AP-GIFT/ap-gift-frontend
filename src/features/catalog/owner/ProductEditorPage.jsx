import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Alert, Button, Spinner, StatusBadge } from '../../../components/ui'
import { fieldErrorMap } from '../../accounts/utils/errors.js'
import { changeProductStatus, createProduct, fetchAdminCategories, fetchAdminProduct, updateProduct } from '../api/catalogApi.js'
import { useRemote } from '../hooks/useRemote.js'
import { PRODUCT_STATUS } from '../utils/catalogFormat.js'
import OwnerHeader from './OwnerHeader.jsx'
import { initialForm, toRequest } from '../utils/productForm.js'
import ProductForm from './ProductForm.jsx'
import ProductImagesManager from './ProductImagesManager.jsx'

async function loadEditor(id) {
  const [categories, product] = await Promise.all([fetchAdminCategories(), id ? fetchAdminProduct(id) : Promise.resolve(null)])
  return { categories, product }
}

/** Editor body; mounted with a key per loaded product so the form state starts from the server copy. */
function Editor({ categories, initialProduct }) {
  const navigate = useNavigate()
  const [product, setProduct] = useState(initialProduct)
  const [form, setForm] = useState(() => initialForm(initialProduct, categories))
  const [state, setState] = useState({ saving: false, error: null, notice: null, fieldErrors: null })

  async function submit(event) {
    event.preventDefault()
    setState({ saving: true, error: null, notice: null, fieldErrors: null })
    try {
      if (!product) {
        const created = await createProduct(toRequest(form))
        navigate(`/owner/products/${created.id}`, { replace: true, state: { created: true } })
        return
      }
      const saved = await updateProduct(product.id, toRequest(form, product.version))
      setProduct(saved)
      setForm(initialForm(saved, categories))
      setState({ saving: false, error: null, notice: 'Changes saved.', fieldErrors: null })
    } catch (error) {
      setState({ saving: false, error, notice: null, fieldErrors: fieldErrorMap(error) })
    }
  }

  async function setStatus(status) {
    setState({ saving: true, error: null, notice: null, fieldErrors: null })
    try {
      const saved = await changeProductStatus(product.id, status)
      setProduct(saved)
      setForm(initialForm(saved, categories))
      const notice = { ACTIVE: 'Product is now visible on the website.', INACTIVE: 'Product is hidden from the website.', ARCHIVED: 'Product archived. Past orders keep their details.' }[status]
      setState({ saving: false, error: null, notice, fieldErrors: null })
    } catch (error) {
      setState({ saving: false, error, notice: null, fieldErrors: null })
    }
  }

  const status = product ? PRODUCT_STATUS[product.status] : null
  return (
    <div>
      <Link to="/owner/products" className="text-small text-muted hover:text-rose">← Products and Categories</Link>
      <OwnerHeader
        eyebrow="Workspace / Catalog"
        title={product ? product.name : 'Add Product'}
        intro={product ? `Last updated ${new Date(product.updatedAt).toLocaleString()}` : 'New products start inactive. Activate them when they are ready.'}
        actions={product && (
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            {product.status === 'ACTIVE' && <a href={`/products/${product.slug}`} target="_blank" rel="noreferrer" className="text-small text-rose hover:underline">View on website ↗</a>}
            {product.status === 'INACTIVE' && <Button onClick={() => setStatus('ACTIVE')} disabled={state.saving}>Activate</Button>}
            {product.status === 'ACTIVE' && <Button variant="secondary" onClick={() => setStatus('INACTIVE')} disabled={state.saving}>Deactivate</Button>}
            {product.status !== 'ARCHIVED' && <Button variant="ghost" onClick={() => setStatus('ARCHIVED')} disabled={state.saving}>Archive</Button>}
            {product.status === 'ARCHIVED' && <Button variant="secondary" onClick={() => setStatus('INACTIVE')} disabled={state.saving}>Restore</Button>}
          </div>
        )}
      />
      {state.notice && <Alert tone="success" className="mb-4">{state.notice}</Alert>}
      {state.error && <Alert tone="error" className="mb-4" title="Not saved">{state.error.message}</Alert>}
      {product?.status === 'ARCHIVED' ? (
        <Alert tone="warning">Archived products cannot be edited. Restore it to make changes.</Alert>
      ) : (
        <div className="flex flex-col gap-6">
          {product && <ProductImagesManager product={product} onChange={setProduct} />}
          <ProductForm form={form} setForm={setForm} categories={categories} fieldErrors={state.fieldErrors} onSubmit={submit}
            saving={state.saving} submitLabel={product ? 'Save changes' : 'Create product'} />
          {!product && <p className="text-caption text-muted">You can add images after the product is created.</p>}
        </div>
      )}
    </div>
  )
}

/** Add and edit product screen (A06 add/edit forms, image and variant management). */
export default function ProductEditorPage() {
  const { id } = useParams()
  const { data, error, loading, reload } = useRemote(() => loadEditor(id), `editor:${id ?? 'new'}`)
  if (error && !data) {
    return <Alert tone="error" action={<Button size="sm" variant="secondary" onClick={reload}>Try again</Button>}>{error.message}</Alert>
  }
  if (!data || loading) return <div className="flex justify-center py-24"><Spinner label="Loading product" /></div>
  return <Editor key={data.product?.id ?? 'new'} categories={data.categories} initialProduct={data.product} />
}
