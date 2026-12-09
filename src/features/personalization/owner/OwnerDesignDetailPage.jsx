import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert, Spinner } from '../../../components/ui'
import { getOwnerDesign } from '../api/cartApi.js'
import OwnerDesignPanel from './OwnerDesignPanel.jsx'

/** /owner/designs/:id: standalone host for the reusable design panel until A09 (Module 4) embeds it. */
export default function OwnerDesignDetailPage() {
  const { id } = useParams()
  const [design, setDesign] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    getOwnerDesign(id).then(setDesign, setError)
  }, [id])
  return (
    <div>
      <Link to="/owner/designs" className="text-small text-rose hover:underline">← Design approvals</Link>
      {error && <Alert tone="error" className="mt-4">{error.message}</Alert>}
      {!design && !error && <Spinner className="mt-6" label="Loading design" />}
      {design && (
        <>
          <h1 className="mt-3 text-4xl">{design.productName}</h1>
          <p className="mb-6 text-small text-muted">Order {design.subjectReference}</p>
          <OwnerDesignPanel design={design} onChange={setDesign} />
        </>
      )}
    </div>
  )
}
