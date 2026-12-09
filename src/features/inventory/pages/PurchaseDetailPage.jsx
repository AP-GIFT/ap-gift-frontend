import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import OwnerHeader from '../../../components/common/OwnerHeader.jsx'
import { Alert, Button, Dialog, Spinner, StatusBadge, TextField } from '../../../components/ui'
import { useRemote } from '../../../hooks/useRemote.js'
import { formatDate } from '../../../utils/format.js'
import { cancelPurchase, fetchPurchase } from '../api/inventoryApi.js'
import ReceiveStockForm from '../components/ReceiveStockForm.jsx'
import { RECEIVING_STATUS, actorLabel, errorMessage, money, paymentLabel } from '../utils/inventoryFormat.js'

/** Purchase details, receipts history, receiving and cancellation. */
export default function PurchaseDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const remote = useRemote(() => fetchPurchase(id), `purchase-${id}`)
  const [override, setOverride] = useState(null)
  const [notice, setNotice] = useState(location.state?.notice ?? null)
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const [state, setState] = useState({ busy: false, error: null })

  const p = override?.id === Number(id) ? override : remote.data
  if (remote.error) return <Alert tone="error">{remote.error.message}</Alert>
  if (!p) return <Spinner className="mt-10" />

  const rs = RECEIVING_STATUS[p.receivingStatus]
  const open = p.receivingStatus === 'PENDING_RECEIPT' || p.receivingStatus === 'PARTIALLY_RECEIVED'
  const canCancel = p.receivingStatus === 'PENDING_RECEIPT'

  async function confirmCancel() {
    setState({ busy: true, error: null })
    try {
      setOverride(await cancelPurchase(p.id, { reason: reason.trim() || null, version: p.version }))
      setCancelling(false)
      setNotice('Purchase cancelled. Inventory did not change.')
      setState({ busy: false, error: null })
    } catch (error) {
      setState({ busy: false, error })
    }
  }

  return (
    <div>
      <OwnerHeader
        eyebrow="Workspace / Procurement"
        title={p.reference}
        intro={`${p.supplierName} · purchased ${formatDate(p.purchaseDate)}${p.supplierInvoiceNo ? ` · invoice ${p.supplierInvoiceNo}` : ''}`}
        actions={
          <>
            <Link to="/owner/purchases" className="inline-flex h-11 items-center rounded-input px-5 text-button hover:bg-rose-pale">Back to purchases</Link>
            {open && <Link to={`/owner/purchases/${p.id}/edit`} className="inline-flex h-11 items-center rounded-input border border-rose bg-surface px-5 text-button text-rose hover:bg-rose-pale">Edit</Link>}
            {canCancel && <Button variant="danger" onClick={() => setCancelling(true)}>Cancel Purchase</Button>}
          </>
        }
      />
      {notice && <Alert tone="success" className="mb-4">{notice}</Alert>}

      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Receiving status</p><StatusBadge className="mt-3" tone={rs.tone}>{rs.label}</StatusBadge></div>
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Total cost</p><p className="mt-3 font-display text-2xl">{money(p.totalCost)}</p></div>
        <div className="rounded-card border border-border bg-surface p-4"><p className="text-small text-muted">Units</p><p className="mt-3 text-small">{p.orderedUnits} ordered · {p.acceptedUnits} accepted · {p.damagedUnits} damaged · {p.missingUnits} missing</p></div>
        <div className="rounded-card border border-border bg-surface p-4">
          <p className="text-small text-muted">Supplier payment</p>
          <p className="mt-3 text-small">{paymentLabel(p.payment)}</p>
          <p className="mt-1 text-caption text-muted">{p.financeConnected ? 'Recorded in Payments (Module 7)' : 'Payments are recorded by Module 7 once released'}</p>
        </div>
      </div>
      {p.receivingStatus === 'CANCELLED' && <Alert tone="warning" className="mt-4">Cancelled on {formatDate(p.cancelledAt)}{p.cancelReason ? `: ${p.cancelReason}` : ''}</Alert>}

      <section className="mt-6 overflow-x-auto rounded-card border border-border bg-surface">
        <table className="w-full min-w-[56rem] text-left text-small">
          <thead className="bg-rose-pale">
            <tr>{['Product variant', 'SKU', 'Ordered', 'Unit cost', 'Line total', 'Accepted', 'Damaged', 'Missing', 'Still expected'].map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-border">
            {p.items.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-3">{i.productName} · {i.variantLabel}</td>
                <td className="px-4 py-3 text-muted">{i.sku}</td>
                <td className="px-4 py-3">{i.orderedQuantity}</td>
                <td className="px-4 py-3">{money(i.unitCost)}</td>
                <td className="px-4 py-3">{money(i.lineTotal)}</td>
                <td className="px-4 py-3">{i.acceptedQuantity}</td>
                <td className="px-4 py-3">{i.damagedQuantity}</td>
                <td className="px-4 py-3">{i.missingQuantity}</td>
                <td className="px-4 py-3 font-semibold">{i.remainingQuantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {open && <div className="mt-6"><ReceiveStockForm key={p.version} purchase={p} onReceived={(updated) => { setOverride(updated); setNotice('Receipt saved. Accepted units were added to inventory.') }} /></div>}

      <section className="mt-6 rounded-card border border-border bg-surface p-5">
        <h2 className="text-2xl">Receipts</h2>
        {p.receipts.length === 0 && <p className="mt-2 text-small text-muted">No stock received yet.</p>}
        <ul className="mt-3 divide-y divide-border">
          {p.receipts.map((r) => (
            <li key={r.id} className="py-3 text-small">
              <p className="font-medium">Received {formatDate(r.receivedDate)} <span className="text-muted">· recorded by {actorLabel(r.createdBy)}</span></p>
              <p className="text-muted">
                {r.lines.map((l) => {
                  const item = p.items.find((i) => i.id === l.purchaseItemId)
                  return `${item?.productName ?? 'Item'}: ${l.acceptedQuantity} accepted, ${l.damagedQuantity} damaged, ${l.missingQuantity} missing`
                }).join(' · ')}
              </p>
              {r.notes && <p className="text-muted">{r.notes}</p>}
            </li>
          ))}
        </ul>
      </section>
      {p.notes && <p className="mt-4 text-small text-muted">Notes: {p.notes}</p>}

      <Dialog open={cancelling} onClose={() => setCancelling(false)} title="Cancel this purchase?">
        <p className="text-small text-muted">Only purchases without received stock can be cancelled. Inventory does not change.</p>
        <TextField className="mt-4" label="Reason (optional)" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
        {state.error && <Alert tone="error" className="mt-4">{errorMessage(state.error)}</Alert>}
        <div className="mt-4 flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setCancelling(false)}>Keep purchase</Button>
          <Button variant="danger" loading={state.busy} onClick={confirmCancel}>Cancel Purchase</Button>
        </div>
      </Dialog>
    </div>
  )
}
