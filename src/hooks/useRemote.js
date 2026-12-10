import { useCallback, useEffect, useEffectEvent, useState } from 'react'

/**
 * Loads data for a key and reloads when the key changes. An optional poll interval refreshes
 * visible pages in the background. Returns { data, error, loading, reload }.
 * Data of the previous key stays visible while the next one loads.
 */
export function useRemote(loader, key, { pollInterval = 0 } = {}) {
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

  useEffect(() => {
    if (!pollInterval) return undefined
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') reload()
    }, pollInterval)
    return () => window.clearInterval(timer)
  }, [pollInterval, reload])

  return { data: state.data, error: state.error, loading: state.key !== requestKey, reload }
}
