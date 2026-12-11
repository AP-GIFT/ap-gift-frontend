import { useId, useState } from 'react'
import { Alert, Button, StatusBadge, TextArea } from '../../../components/ui'
import { uploadDesignVersion } from '../api/cartApi.js'
import DesignVersionHistory, { FeedbackList } from '../components/DesignVersionHistory.jsx'
import PrivateImage from '../components/PrivateImage.jsx'
import { DESIGN_STATUS, VERSION_STATUS, formatDateTime } from '../utils/cartFormat.js'

const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']

/**
 * Reusable owner design panel (A09 design approval section). Module 4/5 screens can embed it
 * with a DesignView from GET /admin/designs/{id}; onChange receives the updated view.
 */
export default function OwnerDesignPanel({ design, onChange }) {
  const [file, setFile] = useState(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const inputId = `design-file-${useId()}`
  const status = DESIGN_STATUS[design.status] ?? { label: design.status, tone: 'neutral' }
  const current = design.versions.find((v) => v.versionNumber === design.currentVersion)

  async function submit(e) {
    e.preventDefault()
    if (!file) return setError('Choose the design file.')
    if (!TYPES.includes(file.type)) return setError('Use a PNG, JPG, WebP or PDF file.')
    if (file.size > 5 * 1024 * 1024) return setError('The file is larger than 5 MB.')
    setBusy(true)
    setError(null)
    try {
      onChange(await uploadDesignVersion(design.id, file, note.trim()))
      setFile(null)
      setNote('')
      e.target.reset()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">Design approval</h2>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      {design.customerInstructions && <p className="mt-3 text-small"><span className="font-semibold">Customer instructions: </span>{design.customerInstructions}</p>}
      {current && (
        <div className="mt-4 grid gap-4 sm:grid-cols-[200px_1fr]">
          <PrivateImage url={current.fileUrl} contentType={current.contentType} alt={`Version ${current.versionNumber}`} className="w-full rounded-input object-cover" />
          <div>
            <p className="text-label">Version {current.versionNumber} · {VERSION_STATUS[current.status] ?? current.status}</p>
            <p className="text-caption text-muted">Uploaded {formatDateTime(current.createdAt)}</p>
            <FeedbackList feedback={current.feedback} />
          </div>
        </div>
      )}
      {design.canUpload ? (
        <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
          {error && <Alert tone="error">{error}</Alert>}
          <label className="text-label" htmlFor={inputId}>{current ? 'Upload a new version' : 'Upload the design'}</label>
          <div className="flex flex-wrap items-center gap-3">
            <input id={inputId} type="file" accept={TYPES.join(',')} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setError(null) }} className="sr-only" />
            <label htmlFor={inputId} className="inline-flex h-10 cursor-pointer items-center rounded-input border border-rose px-4 text-button text-rose hover:bg-rose-pale focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-rose">
              Choose image or PDF
            </label>
            <span className="min-w-0 break-all text-small text-muted" aria-live="polite">{file?.name ?? 'No file selected'}</span>
            {file && <button type="button" className="text-small text-rose underline-offset-2 hover:underline" onClick={() => { setFile(null); const input = document.getElementById(inputId); if (input) input.value = '' }}>Remove</button>}
          </div>
          <p className="text-caption text-muted">PNG, JPG, WebP or PDF, up to 5 MB. Earlier versions are kept.</p>
          <TextArea label="Note for the customer (optional)" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          <Button type="submit" loading={busy} disabled={!file} className="self-start">Upload and Send to Customer</Button>
        </form>
      ) : (
        <p className="mt-4 text-small text-muted">
          {design.status === 'APPROVED' ? 'The customer approved this design. No more versions can be uploaded.' : 'Waiting for the customer to review the current version.'}
        </p>
      )}
      <DesignVersionHistory versions={design.versions} current={design.currentVersion} title="Version history" />
    </section>
  )
}
