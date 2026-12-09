import { useCallback, useEffect, useEffectEvent, useState } from 'react'

/**
 * Loads data for a key and reloads when the key changes. Returns { data, error, loading, reload }.
 * Data of the previous key stays visible while the next one loads.
 */
export function useRemote(loader, key) {
  const [nonce, setNonce] = useState(0)
  const requestKey = `${key}#${nonce}`
  const [state, setState] = useState({ key: null, data: null, error: null })
  const load = useEffectEvent(() => loader())

  useEffect(() => {
    let active = true
    load().then(
      (data) => active && setState({ key: requestKey, data, error: null }),
      (error) => active && setState((s) => ({ key: requestKey, data: s.data, error })),
    )
    return () => {
      active = false
    }
  }, [requestKey])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { data: state.data, error: state.error, loading: state.key !== requestKey, reload }
}
