import { useState } from 'react'
import { Link, useParams } from 'react-router'
import OrderCostingPanel from './OrderCostingPanel.jsx'
import OrderPaymentPanel from './OrderPaymentPanel.jsx'

/** A10 detail for one order: payment actions next to the owner-only costing and profit. */
export default function OwnerOrderPaymentPage() {
  const { reference } = useParams()
  const [version, setVersion] = useState(0)
  return (
    <div>
      <Link to="/owner/payments" className="text-small text-rose">← Payment Management</Link>
      <h1 className="mt-2 text-4xl">Payments for {reference}</h1>
      <p className="text-small text-muted"><Link className="text-rose" to={`/owner/orders/${encodeURIComponent(reference)}`}>Open order details</Link></p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <OrderPaymentPanel orderReference={reference} onChanged={() => setVersion((v) => v + 1)} />
        <OrderCostingPanel orderReference={reference} refreshKey={version} />
      </div>
    </div>
  )
}
