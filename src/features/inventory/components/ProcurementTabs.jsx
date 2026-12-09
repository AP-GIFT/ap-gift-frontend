import { useNavigate } from 'react-router'
import { Tabs } from '../../../components/ui'

/** Purchases | Suppliers tabs of the A08 screens. */
export default function ProcurementTabs({ value }) {
  const navigate = useNavigate()
  return (
    <Tabs
      label="Procurement"
      value={value}
      onChange={(v) => navigate(v === 'suppliers' ? '/owner/purchases/suppliers' : '/owner/purchases')}
      tabs={[
        { value: 'purchases', label: 'Purchases' },
        { value: 'suppliers', label: 'Suppliers' },
      ]}
    />
  )
}
