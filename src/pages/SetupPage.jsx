import { useCallback, useEffect, useState } from 'react'
import { Alert, Button, Card, EmptyState, Spinner, StatusBadge, TextField } from '../components/ui'
import { API_BASE_URL } from '../constants/config.js'
import { fetchHealth } from '../services/healthService.js'
import { formatDate, formatMoney } from '../utils/format.js'

const SWATCHES = [
  ['rose', 'bg-rose', '#A33D58'],
  ['rose-pale', 'bg-rose-pale', '#F7E7EA'],
  ['cream', 'bg-cream', '#FCF8F2'],
  ['gold', 'bg-gold', '#A87C38'],
  ['surface', 'bg-surface', '#FFFFFF'],
  ['ink', 'bg-ink', '#30282B'],
  ['muted', 'bg-muted', '#75666C'],
  ['border', 'bg-border', '#E9DDE0'],
  ['success', 'bg-success', '#35624B'],
]

/**
 * TEMPORARY developer page to verify the foundation (tokens, components and the
 * backend connection). Remove once real screens exist.
 */
export default function SetupPage() {
  const [health, setHealth] = useState({ state: 'loading' })

  const checkHealth = useCallback(() => {
    fetchHealth()
      .then((data) => setHealth({ state: 'ok', data }))
      .catch((error) => setHealth({ state: 'error', error }))
  }, [])

  useEffect(() => {
    checkHealth()
  }, [checkHealth])

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-4xl font-bold">Foundation setup check</h1>
        <p className="mt-2 text-muted">Temporary page for developers. API base URL: {API_BASE_URL}</p>
      </header>

      <Card>
        <h2 className="text-2xl font-semibold">Backend connection</h2>
        <div className="mt-4">
          {health.state === 'loading' && <Spinner label="Checking /health" />}
          {health.state === 'ok' && (
            <Alert tone="success" title="Backend reachable">
              Status {health.data.status}, server time {health.data.time}
            </Alert>
          )}
          {health.state === 'error' && (
            <Alert
              tone="error"
              title="Backend not reachable"
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setHealth({ state: 'loading' })
                    checkHealth()
                  }}
                >
                  Try again
                </Button>
              }
            >
              {health.error.message}
            </Alert>
          )}
        </div>
      </Card>

      <Card>
        <h2 className="text-2xl font-semibold">Colours</h2>
        <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {SWATCHES.map(([name, className, hex]) => (
            <li key={name} className="flex items-center gap-3">
              <span className={`size-10 rounded-input border border-border ${className}`} />
              <span className="text-caption">
                {name}
                <br />
                <span className="text-muted">{hex}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="text-2xl font-semibold">Typography</h2>
        <p className="mt-4 font-display text-3xl font-bold">Playfair Display heading</p>
        <p className="text-body">Body 16/26 Inter. {formatMoney('1250.00')} on {formatDate('2026-12-24')}</p>
        <p className="text-small text-muted">Small 14/22</p>
        <p className="text-label">Label 14/20</p>
        <p className="text-caption text-muted">Caption 12/18</p>
      </Card>

      <Card variant="feature">
        <h2 className="text-2xl font-semibold">Components</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button loading>Saving</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <StatusBadge>Neutral</StatusBadge>
          <StatusBadge tone="info">Info</StatusBadge>
          <StatusBadge tone="success">Success</StatusBadge>
          <StatusBadge tone="warning">Warning</StatusBadge>
          <StatusBadge tone="danger">Danger</StatusBadge>
          <StatusBadge tone="accent">Accent</StatusBadge>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <TextField label="Text field" placeholder="Placeholder" hint="Helper text" />
          <TextField label="With error" required defaultValue="Invalid" error="This field has an error" />
        </div>
        <EmptyState title="Empty state" description="Shown when a list has no items yet." />
      </Card>
    </div>
  )
}
