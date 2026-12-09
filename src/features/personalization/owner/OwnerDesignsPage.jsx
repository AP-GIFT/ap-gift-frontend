import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Alert, EmptyState, SelectField, Spinner, StatusBadge } from '../../../components/ui'
import { listOwnerDesigns } from '../api/cartApi.js'
import { DESIGN_STATUS, formatDateTime } from '../utils/cartFormat.js'

const FILTERS = [{ value: '', label: 'All statuses' }, ...Object.entries(DESIGN_STATUS).map(([value, s]) => ({ value, label: s.label }))]

/** /owner/designs: every design approval, newest activity first. */
export default function OwnerDesignsPage() {
  const [status, setStatus] = useState('')
  const [designs, setDesigns] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let active = true
    listOwnerDesigns(status ? { status } : {}).then((d) => active && setDesigns(d), (e) => active && setError(e))
    return () => {
      active = false
    }
  }, [status])
  return (
    <div>
      <h1 className="text-4xl">Design Approvals</h1>
      <p className="mt-2 text-small text-muted">Mug designs linked to customer orders. Requests are opened by the orders module when a personalized mug is ordered.</p>
      <SelectField label="Status" className="mt-6 max-w-xs" options={FILTERS} value={status} onChange={(e) => { setDesigns(null); setStatus(e.target.value) }} />
      {error && <Alert tone="error" className="mt-4">{error.message}</Alert>}
      {!designs && !error && <Spinner className="mt-6" label="Loading designs" />}
      {designs?.length === 0 && <EmptyState className="mt-6" title="No design requests" description="They appear once customers order personalized mugs." />}
      {designs?.length > 0 && (
        <ul className="mt-6 flex flex-col gap-3">
          {designs.map((d) => {
            const s = DESIGN_STATUS[d.status] ?? { label: d.status, tone: 'neutral' }
            return (
              <li key={d.id}>
                <Link to={`/owner/designs/${d.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 hover:border-rose">
                  <div>
                    <p className="text-label">{d.productName}</p>
                    <p className="text-caption text-muted">{d.subjectReference} · version {d.currentVersion} · {formatDateTime(d.updatedAt)}</p>
                  </div>
                  <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
