import { useId, useState } from 'react'
import { cn } from '../../../utils/cn.js'
import { uploadReferenceImage } from '../api/cartApi.js'
import { imageProblem } from '../utils/cartFormat.js'
import PrivateImage from './PrivateImage.jsx'

/**
 * Reference image input (personalization, special requests, bulk inquiries). Uploads straight away
 * to the cart's private storage and reports the uploaded file { id, fileName, url } through onChange.
 */
export default function ReferenceImageUpload({ label = 'Reference image (optional)', value, onChange, hint, required = false }) {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [dragging, setDragging] = useState(false)

  const handle = async (file) => {
    const problem = imageProblem(file)
    if (problem) {
      setError(problem)
      return
    }
    setBusy(true)
    setError(null)
    try {
      onChange(await uploadReferenceImage(file))
    } catch (e) {
      setError(e.message ?? 'Your reference image did not upload. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <label htmlFor={id} className="text-label text-ink">
        {label}
        {required && <span className="text-rose"> *</span>}
      </label>
      <div
        className={cn(
          'mt-2 flex min-h-24 flex-col justify-center gap-2 rounded-input border border-dashed bg-surface p-4 text-small',
          dragging ? 'border-rose bg-rose-pale' : 'border-border',
        )}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handle(e.dataTransfer.files?.[0])
        }}
      >
        {value ? (
          <div className="flex items-center gap-4">
            <PrivateImage url={value.url} alt="Uploaded reference" className="h-16 w-16 rounded-input" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-ink">{value.fileName}</p>
              <p className="text-caption text-success">✓ Uploaded</p>
            </div>
            <button type="button" className="text-small text-rose hover:underline" onClick={() => onChange(null)}>Remove</button>
          </div>
        ) : (
          <label htmlFor={id} className="cursor-pointer text-muted">
            <span aria-hidden="true">↑ </span>
            {busy ? 'Uploading…' : 'Choose image or drop it here'}
          </label>
        )}
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            handle(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      <p className="mt-1 text-caption text-muted">{hint ?? 'JPG, PNG or WebP · up to 5 MB'}</p>
      {error && (
        <p role="alert" className="mt-1 text-caption text-danger">
          ! Your reference image did not upload. {error} Your other details are still here.
        </p>
      )}
    </div>
  )
}
