import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Alert, EmptyState, Spinner, StatusBadge } from '../../../components/ui'
import { listMyDesigns } from '../api/cartApi.js'
import { DESIGN_STATUS, formatDateTime } from '../utils/cartFormat.js'

/** /account/designs: the customer's mug design approvals. */
export default function MyDesignsPage() {
  const [designs, setDesigns] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    listMyDesigns().then(setDesigns, setError)
  }, [])
  if (error) return <Alert tone="error">{error.message}</Alert>
  if (!designs) return <Spinner label="Loading designs" />
  return (
    <section>
      <h2 className="font-display text-3xl">Design approvals</h2>
      <p className="mt-2 text-small text-muted">Review the designs the owner prepares for your personalized mugs.</p>
      {designs.length === 0 ? (
        <EmptyState className="mt-6" title="No designs yet" description="Designs appear here after you order a personalized mug and the owner prepares it." />
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {designs.map((d) => {
            const s = DESIGN_STATUS[d.status] ?? { label: d.status, tone: 'neutral' }
            return (
              <li key={d.id}>
                <Link to={`/account/designs/${d.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4 hover:border-rose">
                  <div>
                    <p className="text-label text-ink">{d.productName}</p>
                    <p className="text-caption text-muted">Order {d.subjectReference} · updated {formatDateTime(d.updatedAt)}</p>
                  </div>
                  <StatusBadge tone={s.tone}>{s.label}</StatusBadge>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
