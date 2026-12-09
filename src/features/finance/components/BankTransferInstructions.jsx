import { Alert, Button, Card } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import PaymentStatusBadge from './PaymentStatusBadge.jsx'

/**
 * C08 Bank Transfer Instructions for the customer's own confirmed order. `instructions` is the
 * BankTransferInstructions contract ({ orderReference, amountDue, outstanding, bankName, branch,
 * accountHolder, accountNumber, instructions, status }), loaded by Module 4's order page.
 */
export default function BankTransferInstructions({ instructions, onUploadReceipt }) {
  if (!instructions) return null
  const rows = [
    ['Order reference', instructions.orderReference],
    ['Amount due', formatMoney(instructions.outstanding ?? instructions.amountDue)],
    ['Bank and branch', `${instructions.bankName}, ${instructions.branch}`],
    ['Account holder', instructions.accountHolder],
    ['Account number', instructions.accountNumber],
  ]
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card>
        <h2 className="text-2xl">Transfer details</h2>
        <p className="mt-1 text-small text-muted">Transfer only after your order is confirmed. Check the details before you send money.</p>
        <dl className="mt-4 divide-y divide-border rounded-input border border-border">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:justify-between">
              <dt className="text-small text-muted">{label}</dt>
              <dd className="font-medium text-ink sm:text-right">{value}</dd>
            </div>
          ))}
        </dl>
        {instructions.instructions && <p className="mt-4 whitespace-pre-line text-small text-ink">{instructions.instructions}</p>}
        <p className="mt-3 text-caption text-muted">Use the order reference as the payment reference.</p>
        {onUploadReceipt && (
          <div className="mt-5 flex justify-end">
            <Button onClick={onUploadReceipt}>Upload Payment Receipt</Button>
          </div>
        )}
      </Card>
      <div className="flex flex-col gap-4">
        <Alert tone="info" title="Manual verification">
          AP Gift will check the receipt and update the payment status separately. Uploading a receipt does not mark the order as paid.
        </Alert>
        <div className="flex items-center gap-2 text-small text-muted">
          Payment status <PaymentStatusBadge status={instructions.status} />
        </div>
      </div>
    </div>
  )
}
