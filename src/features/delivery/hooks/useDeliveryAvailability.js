import { useEffect, useState } from 'react'
import { fetchAvailability } from '../api/deliveryApi.js'
import { monthEnd, monthStart } from '../utils/deliveryDates.js'

/**
 * Loads backend availability for one month (or the default window when month is null).
 * query: { areaId, district, town, variantIds, productIds, extraPreparationDays, refreshKey }.
 * Keeps the previous result while the next one loads, so the calendar does not flicker.
 */
export default function useDeliveryAvailability(month, query) {
  const key = JSON.stringify({ month, ...query })
  const [state, setState] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    let active = true
    const q = JSON.parse(key)
    const range = q.month ? { from: monthStart(q.month), to: monthEnd(q.month) } : {}
    fetchAvailability({ ...q, ...range }).then(
      (data) => active && setState({ key, data, error: null }),
      (error) => active && setState((s) => ({ key, data: s.data, error })),
    )
    return () => {
      active = false
    }
  }, [key])

  return { data: state.data, error: state.error, loading: state.key !== key }
}
