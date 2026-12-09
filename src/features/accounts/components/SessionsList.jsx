import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Spinner, StatusBadge } from '../../../components/ui'
import { formatDate } from '../../../utils/format.js'
import { fetchSessions, revokeOtherSessions, revokeSession } from '../api/accountApi.js'
import { errorMessage } from '../utils/errors.js'

function describeAgent(agent) {
  if (!agent) return 'Unknown browser'
  const browser = /Edg\//.test(agent) ? 'Edge' : /Chrome\//.test(agent) ? 'Chrome' : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'Browser'
  const os = /Windows/.test(agent) ? 'Windows' : /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' : /Mac OS/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : ''
  return os ? `${browser} on ${os}` : browser
}

/** Signed-in devices with sign-out controls (server-side session revocation). */
export default function SessionsList() {
  const [state, setState] = useState({ loading: true, sessions: [], error: null })
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    fetchSessions()
      .then((sessions) => setState({ loading: false, sessions, error: null }))
      .catch((error) => setState({ loading: false, sessions: [], error }))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function run(action) {
    setBusy(true)
    try {
      await action()
      load()
    } catch (error) {
      setState((s) => ({ ...s, error }))
    } finally {
      setBusy(false)
    }
  }

  if (state.loading) return <Spinner label="Loading sessions" />
  return (
    <div className="flex flex-col gap-4">
      {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
      <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface">
        {state.sessions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="text-label text-ink">
                {describeAgent(s.userAgent)} {s.current && <StatusBadge tone="success">This device</StatusBadge>}
              </p>
              <p className="text-caption text-muted">
                Signed in {formatDate(s.createdAt, { dateStyle: 'medium', timeStyle: 'short' })} · last active{' '}
                {formatDate(s.lastUsedAt, { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            </div>
            {!s.current && (
              <Button variant="secondary" size="sm" disabled={busy} onClick={() => run(() => revokeSession(s.id))}>
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {state.sessions.length > 1 && (
        <div>
          <Button variant="secondary" disabled={busy} onClick={() => run(revokeOtherSessions)}>
            Sign out all other devices
          </Button>
        </div>
      )}
    </div>
  )
}
