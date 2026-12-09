import { useEffect, useState } from 'react'
import { SelectField } from '../../../components/ui'
import { formatMoney } from '../../../utils/format.js'
import { fetchDeliveryAreas } from '../api/deliveryApi.js'

/** Area eligibility selection: only owner-approved active areas, each with its configured charge. */
export default function DeliveryAreaSelect({ value, onChange, nearbyOnly = false, error, label = 'Delivery area', disabled }) {
  const [areas, setAreas] = useState(null)
  const [loadError, setLoadError] = useState(null)

  useEffect(() => {
    fetchDeliveryAreas().then(setAreas, setLoadError)
  }, [])

  if (loadError) return <p className="text-caption text-danger">{loadError.message}</p>
  if (areas && areas.length === 0) {
    return <p className="text-small text-muted">Delivery areas have not been set up by the shop yet. Please contact the shop.</p>
  }
  const options = [
    { value: '', label: areas ? 'Choose a delivery area' : 'Loading areas…' },
    ...(areas ?? []).map((a) => ({
      value: String(a.id),
      label: `${a.name}${a.town ? '' : ` (all of ${a.district})`} · ${formatMoney(a.deliveryCharge)}${nearbyOnly && !a.cakeDeliveryAllowed ? ' · not for cakes' : ''}`,
    })),
  ]
  return (
    <SelectField
      label={label}
      required
      disabled={disabled || !areas}
      value={value ? String(value) : ''}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      options={options}
      error={error}
    />
  )
}
