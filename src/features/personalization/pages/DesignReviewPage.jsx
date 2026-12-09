import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Button, Dialog, Spinner, StatusBadge, TextArea } from '../../../components/ui'
import { approveDesign, getMyDesign, requestDesignChanges } from '../api/cartApi.js'
import DesignVersionHistory, { FeedbackList } from '../components/DesignVersionHistory.jsx'
import PrivateImage from '../components/PrivateImage.jsx'
import { DESIGN_STATUS, formatDateTime } from '../utils/cartFormat.js'

/**
 * C05.7 Mug Design Review. Only the current version can be approved or sent back, and only by
 * the customer who owns the order item (the backend enforces this; canDecide mirrors it).
 */
export default function DesignReviewPage() {
  const { id } = useParams()
  const [design, setDesign] = useState(null)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [changes, setChanges] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => getMyDesign(id).then(setDesign, setError), [id])
  useEffect(() => {
    load()
  }, [load])

  if (error) return <Alert tone="error" title="Design not available">{error.message}</Alert>
  if (!design) return <Spinner label="Loading design" />

  const status = DESIGN_STATUS[design.status] ?? { label: design.status, tone: 'neutral' }
  const current = design.versions.find((v) => v.versionNumber === design.currentVersion)

  async function act(fn) {
    setBusy(true)
    setActionError(null)
    try {
      setDesign(await fn())
      setConfirm(false)
      setChanges(false)
      setMessage('')
    } catch (e) {
      setActionError(e.message)
      if (e.code === 'DESIGN_VERSION_NOT_CURRENT' || e.code === 'DESIGN_NOT_AWAITING_DECISION') load()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <Link to="/account/designs" className="text-small text-rose hover:underline">← All designs</Link>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl">{design.productName}</h2>
          <p className="text-caption text-muted">Order {design.subjectReference}</p>
        </div>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
      </div>
      {design.customerInstructions && (
        <p className="mt-4 rounded-input bg-cream p-3 text-small"><span className="font-semibold">Your instructions: </span>{design.customerInstructions}</p>
      )}
      {actionError && <Alert tone="error" className="mt-4">{actionError}</Alert>}

      {!current ? (
        <Alert tone="info" className="mt-6" title="Your design is being prepared">
          The owner will upload a design for you to review. We will show it here.
        </Alert>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <PrivateImage url={current.fileUrl} contentType={current.contentType} alt={`Design version ${current.versionNumber}`}
            className="w-full rounded-card border border-border bg-surface object-contain" />
          <aside className="rounded-card border border-border bg-surface p-5">
            <p className="text-label">Version {current.versionNumber}</p>
            <p className="text-caption text-muted">Uploaded {formatDateTime(current.createdAt)}</p>
            <FeedbackList feedback={current.feedback} />
            {design.status === 'APPROVED' && (
              <Alert tone="success" className="mt-4" title="Design approved">
                You approved version {design.approvedVersion} on {formatDateTime(design.approvedAt)}. Production can begin.
              </Alert>
            )}
            {design.status === 'CHANGES_REQUESTED' && (
              <Alert tone="warning" className="mt-4">Your changes were sent. The owner will upload a new version.</Alert>
            )}
            {design.canDecide && (
              <div className="mt-5 flex flex-col gap-3">
                <Button onClick={() => setConfirm(true)}>Approve Design</Button>
                <Button variant="secondary" onClick={() => setChanges((v) => !v)}>Request Changes</Button>
                {changes && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (message.trim().length < 5) return setActionError('Describe the changes (at least 5 characters).')
                      act(() => requestDesignChanges(design.id, current.versionNumber, message.trim()))
                    }}
                  >
                    <TextArea label="What should change?" required rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
                    <Button type="submit" className="mt-3 w-full" loading={busy}>Send Changes</Button>
                  </form>
                )}
              </div>
            )}
          </aside>
        </div>
      )}

      <DesignVersionHistory versions={design.versions} current={design.currentVersion} />

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Approve this design?">
        <p className="text-small text-muted">After approval the owner starts production. Approved designs cannot be changed.</p>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button loading={busy} onClick={() => act(() => approveDesign(design.id, current.versionNumber))}>Approve</Button>
        </div>
      </Dialog>
    </section>
  )
}
