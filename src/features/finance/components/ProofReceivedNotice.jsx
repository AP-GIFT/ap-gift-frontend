import { Card, StatusBadge } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { PROOF_STATUS } from '../utils/paymentFormat.js'

/** C08 Awaiting Verification: confirmation that the receipt arrived. `proof` is the ProofView contract. */
export default function ProofReceivedNotice({ orderReference, proof, action }) {
  if (!proof) return null
  const s = PROOF_STATUS[proof.status] ?? PROOF_STATUS.SUBMITTED
  return (
    <Card>
      <h2 className="text-2xl">Payment proof received.</h2>
      <p className="mt-1 text-small text-muted">AP Gift will verify your receipt manually. It has not been marked as paid.</p>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-small">
        {orderReference && (<><dt className="text-muted">Order reference</dt><dd className="text-right text-ink">{orderReference}</dd></>)}
        <dt className="text-muted">Status</dt>
        <dd className="text-right"><StatusBadge tone={s.tone}>{s.label}</StatusBadge></dd>
        <dt className="text-muted">Amount reported</dt>
        <dd className="text-right text-ink">{formatMoney(proof.amountReported)}</dd>
        <dt className="text-muted">Transaction reference</dt>
        <dd className="text-right text-ink">{proof.transactionReference}</dd>
      </dl>
      {proof.status === 'REJECTED' && proof.reviewNote && (
        <p className="mt-3 rounded-input bg-danger-pale p-3 text-small text-danger">{proof.reviewNote}</p>
      )}
      {action && <div className="mt-5 flex justify-end">{action}</div>}
    </Card>
  )
}
