import { useRef, useState } from 'react'
import { Alert, Button } from '../../../components/ui'
import { deleteProductImage, reorderProductImages, uploadProductImage } from '../api/catalogApi.js'
import ProductImage from '../components/ProductImage.jsx'

const MAX_IMAGES = 8

/** Upload (PNG, JPEG or WebP up to 5 MB), remove and reorder product photos. The first photo is the cover. */
export default function ProductImagesManager({ product, onChange }) {
  const input = useRef(null)
  const [altText, setAltText] = useState('')
  const [state, setState] = useState({ busy: false, error: null })
  const images = product.images

  async function run(task) {
    setState({ busy: true, error: null })
    try {
      onChange(await task())
      setState({ busy: false, error: null })
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  const move = (index, delta) => {
    const ids = images.map((i) => i.id)
    const [id] = ids.splice(index, 1)
    ids.splice(index + delta, 0, id)
    run(() => reorderProductImages(product.id, ids))
  }

  return (
    <section className="rounded-card border border-border bg-surface p-6">
      <h2 className="text-2xl">Images</h2>
      <p className="mt-1 text-small text-muted">PNG, JPEG or WebP, up to 5 MB each, at most {MAX_IMAGES}. The first image is the cover.</p>
      {state.error && <Alert tone="error" className="mt-4">{state.error.message}</Alert>}
      {images.length === 0 && <p className="mt-4 text-small text-muted">No images yet. Customers see a soft placeholder until you add one.</p>}
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {images.map((image, index) => (
          <li key={image.id} className="rounded-input border border-border p-2">
            <ProductImage image={image} alt={image.altText} className="aspect-square w-full rounded-md" />
            <p className="mt-2 truncate text-caption text-muted" title={image.altText}>{index === 0 ? 'Cover · ' : ''}{image.altText}</p>
            <div className="mt-2 flex justify-between text-caption">
              <span className="flex gap-2">
                <button type="button" disabled={state.busy || index === 0} onClick={() => move(index, -1)} aria-label="Move earlier" className="disabled:opacity-40">←</button>
                <button type="button" disabled={state.busy || index === images.length - 1} onClick={() => move(index, 1)} aria-label="Move later" className="disabled:opacity-40">→</button>
              </span>
              <button type="button" disabled={state.busy} className="text-danger" onClick={() => run(() => deleteProductImage(product.id, image.id))}>Remove</button>
            </div>
          </li>
        ))}
      </ul>
      {images.length < MAX_IMAGES && (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-2 text-label">
            Image description (optional)
            <input value={altText} maxLength={150} onChange={(e) => setAltText(e.target.value)} placeholder={product.name}
              className="h-10 w-64 rounded-input border border-border px-3 font-normal" />
          </label>
          <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) run(() => uploadProductImage(product.id, file, altText.trim()).finally(() => setAltText('')))
            }} />
          <Button variant="secondary" loading={state.busy} onClick={() => input.current?.click()}>Upload image</Button>
        </div>
      )}
    </section>
  )
}
