import { StatusBadge } from '../../../components/ui'
import { jobStatusOf } from '../utils/quotationFormat.js'

export default function JobStatusBadge({ status, className }) {
  const s = jobStatusOf(status)
  return <StatusBadge tone={s.tone} className={className}>{s.label}</StatusBadge>
}
