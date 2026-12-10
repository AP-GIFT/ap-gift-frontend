import { StatusBadge } from '../../../components/ui'
import { CUSTOMER_QUOTATION_STATUS, quotationStatusOf } from '../utils/quotationFormat.js'

/** Quotation status. `customer` switches to the customer wording of C18. */
export default function QuotationStatusBadge({ status, customer = false, className }) {
  const s = quotationStatusOf(status)
  return <StatusBadge tone={s.tone} className={className}>{(customer && CUSTOMER_QUOTATION_STATUS[status]) || s.label}</StatusBadge>
}
