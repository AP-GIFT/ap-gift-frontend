import { useEffect, useState } from 'react'
import { fetchBusinessInfo } from '../api/businessApi.js'

let cache = null
let pending = null

/** Public business profile and published policies, loaded once per page load. */
export function useBusinessInfo() {
  const [state, setState] = useState(() =>
    cache ? { data: cache, error: null, loading: false } : { data: null, error: null, loading: true },
  )

  useEffect(() => {
    if (cache) return undefined
    let active = true
    pending ??= fetchBusinessInfo().finally(() => {
      pending = null
    })
    pending
      .then((data) => {
        cache = data
        if (active) setState({ data, error: null, loading: false })
      })
      .catch((error) => active && setState({ data: null, error, loading: false }))
    return () => {
      active = false
    }
  }, [])

  return state
}

/** Call after the owner saves settings so the storefront shows the new values. */
export function invalidateBusinessInfo() {
  cache = null
}
