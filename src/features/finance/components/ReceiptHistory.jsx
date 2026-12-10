import { StatusBadge } from '../../../components/ui'
import { formatDate, formatMoney } from '../../../utils/format.js'
import { PROOF_STATUS } from '../utils/paymentFormat.js'
import PrivateFileButton from './PrivateFileButton.jsx'

/**
 * C08 verification status: every receipt the customer submitted, its review status and the reason when it was not
 * accepted. A submitted receipt is never shown as paid.
 */
export default function ReceiptHistory({ proofs, showFiles = true }) {
  if (!proofs?.length) return null
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-small">
        <caption className="sr-only">Submitted bank transfer receipts</caption>
        <thead className="text-left text-muted">
          <tr><th className="py-2 pr-3 font-normal">Submitted</th><th className="py-2 pr-3 font-normal">Reference</th><th className="py-2 pr-3 font-normal">Amount</th><th className="py-2 pr-3 font-normal">Status</th>{showFiles && <th className="py-2 font-normal">File</th>}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {proofs.map((p) => {
            const s = PROOF_STATUS[p.status] ?? { label: p.status, tone: 'neutral' }
            return (
              <tr key={p.id}>
                <td className="py-2 pr-3">{formatDate(p.submittedAt)}<span className="block text-caption text-muted">Paid {formatDate(p.paymentDate)}</span></td>
                <td className="py-2 pr-3">{p.transactionReference}</td>
                <td className="py-2 pr-3">{formatMoney(p.amountReported)}</td>
                <td className="py-2 pr-3"><StatusBadge tone={s.tone}>{s.label}</StatusBadge>{p.reviewNote && <span className="mt-1 block text-caption text-danger">Reason: {p.reviewNote}</span>}</td>
                {showFiles && <td className="py-2"><PrivateFileButton url={p.fileUrl} label={p.fileName ?? 'View receipt'} /></td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
