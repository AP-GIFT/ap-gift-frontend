import { Card } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { paymentStatusOf } from '../utils/paymentFormat.js'
import PaymentStatusBadge from './PaymentStatusBadge.jsx'

/**
 * C08 "Payment status" side card. `payment` is the PaymentSummary contract from Module 7
 * ({ status, paymentMethod, amountDue, amountPaid, outstanding }). Amounts are hidden when nothing is due.
 */
export default function PaymentStatusPanel({ payment, title = 'Payment status' }) {
  if (!payment) return null
  const s = paymentStatusOf(payment.status)
  const showAmounts = payment.status !== 'NOT_DUE' && payment.amountDue != null
  return (
    <Card>
      <h2 className="text-xl">{title}</h2>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <PaymentStatusBadge status={payment.status} />
      </div>
      {s.note && <p className="mt-2 text-small text-muted">{s.note}</p>}
      {showAmounts && (
        <dl className="mt-4 grid grid-cols-2 gap-2 text-small">
          <dt className="text-muted">Amount due</dt>
          <dd className="text-right text-ink">{formatMoney(payment.amountDue)}</dd>
          <dt className="text-muted">Verified payments</dt>
          <dd className="text-right text-ink">{formatMoney(payment.amountPaid)}</dd>
          <dt className="font-semibold text-ink">Outstanding</dt>
          <dd className="text-right font-semibold text-ink">{formatMoney(payment.outstanding)}</dd>
        </dl>
      )}
    </Card>
  )
}
