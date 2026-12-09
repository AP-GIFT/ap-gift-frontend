// The owner page header moved to src/components/common (shared by the owner screens of several modules).
import SharedOwnerHeader, { StatCard as SharedStatCard } from '../../../components/common/OwnerHeader.jsx'

export default function OwnerHeader(props) {
  return <SharedOwnerHeader {...props} />
}

export function StatCard(props) {
  return <SharedStatCard {...props} />
}
