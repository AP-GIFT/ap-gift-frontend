import { StatusBadge } from '../../../components/ui'
import { VERSION_STATUS, formatDateTime } from '../utils/cartFormat.js'
import PrivateImage from './PrivateImage.jsx'

const FEEDBACK_LABEL = { OWNER_NOTE: 'Owner note', CHANGE_REQUEST: 'Change request', APPROVAL: 'Approval' }

/** Version history (C05.7 / A09): every uploaded design and its feedback stays visible. */
export default function DesignVersionHistory({ versions, current, title = 'Previous versions' }) {
  const older = versions.filter((v) => v.versionNumber !== current)
  if (older.length === 0) return null
  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl">{title}</h2>
      <ol className="mt-4 flex flex-col gap-4">
        {[...older].reverse().map((v) => (
          <li key={v.versionNumber} className="grid gap-4 rounded-card border border-border bg-surface p-4 sm:grid-cols-[140px_1fr]">
            <PrivateImage url={v.fileUrl} contentType={v.contentType} alt={`Design version ${v.versionNumber}`} className="aspect-square w-full rounded-input object-cover" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-label">Version {v.versionNumber}</p>
                <StatusBadge>{VERSION_STATUS[v.status] ?? v.status}</StatusBadge>
              </div>
              <p className="mt-1 text-caption text-muted">Uploaded {formatDateTime(v.createdAt)}</p>
              <FeedbackList feedback={v.feedback} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function FeedbackList({ feedback }) {
  if (!feedback?.length) return null
  return (
    <ul className="mt-3 flex flex-col gap-2">
      {feedback.map((f, i) => (
        <li key={i} className="rounded-input bg-cream p-3 text-small">
          <p className="text-caption font-semibold text-muted">
            {FEEDBACK_LABEL[f.kind] ?? f.kind} · {formatDateTime(f.createdAt)}
          </p>
          {f.message && <p className="mt-1 whitespace-pre-line text-ink">{f.message}</p>}
        </li>
      ))}
    </ul>
  )
}
