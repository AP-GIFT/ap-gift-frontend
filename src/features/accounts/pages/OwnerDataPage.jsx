import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { Alert, Button, Card, Dialog, EmptyState, PasswordField, Spinner, StatusBadge, TextField } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { DataExportPanel } from '../../delivery'
import { useAuth } from '../../../hooks/useAuth.js'
import { createBackup, downloadBackup, fetchBackups, fetchBackupStatus, restoreBackup } from '../api/backupApi.js'
import { errorMessage } from '../utils/errors.js'

const STATUS_TONE = { CREATED: 'success', RUNNING: 'warning', FAILED: 'danger' }
const STATUS_LABEL = { CREATED: 'Completed', RUNNING: 'In progress', FAILED: 'Failed' }
const TRIGGER_LABEL = { MANUAL: 'Manual', PRE_RESTORE: 'Before restore' }

function formatSize(bytes) {
  if (bytes == null) return '-'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const when = (value) => (value ? new Date(value).toLocaleString() : '-')

/** A15 Data Export and Backup. The Data Export card is Module 8; backups are Module 1. */
export default function OwnerDataPage() {
  const { endSession } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, status: null, backups: [], error: null })
  const [action, setAction] = useState({ busy: false, error: null, notice: null })
  const [restoring, setRestoring] = useState(null)
  const [backupPage, setBackupPage] = useState(0)
  const backupPageSize = 10
  const backupTotalPages = Math.ceil(state.backups.length / backupPageSize)
  const pagedBackups = state.backups.slice(backupPage * backupPageSize, (backupPage + 1) * backupPageSize)
  const timer = useRef(null)

  const load = useCallback(async () => {
    try {
      const [status, backups] = await Promise.all([fetchBackupStatus(), fetchBackups()])
      setState({ loading: false, status, backups, error: null })
      return status
    } catch (error) {
      setState((s) => ({ ...s, loading: false, error }))
      return null
    }
  }, [])

  // Poll while a backup is running.
  useEffect(() => {
    let active = true
    async function tick() {
      const status = await load()
      if (active && status?.running) timer.current = setTimeout(tick, 3000)
    }
    tick()
    return () => {
      active = false
      clearTimeout(timer.current)
    }
  }, [load, state.status?.running])

  async function startBackup() {
    setAction({ busy: true, error: null, notice: null })
    try {
      await createBackup()
      setAction({ busy: false, error: null, notice: 'Backup started. This page updates when it finishes.' })
      await load()
    } catch (error) {
      setAction({ busy: false, error, notice: null })
    }
  }

  async function download(reference) {
    setAction({ busy: true, error: null, notice: null })
    try {
      await downloadBackup(reference)
      setAction({ busy: false, error: null, notice: null })
    } catch (error) {
      setAction({ busy: false, error, notice: null })
    }
  }

  if (state.loading) return <Spinner label="Loading backups" />

  const { status } = state
  const canRestore = status?.restoreEnabled && status?.restoreAllowed

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-4xl">Data and Backup Management</h1>
        <p className="mt-2 text-small text-muted">Create database backups, download them for safe keeping and restore when needed.</p>
      </div>
      <Alert tone="warning" title="Keep backups private">
        Backup files contain customer details and order history. Store downloaded files somewhere safe and never share them.
      </Alert>
      {state.error && <Alert tone="error">{errorMessage(state.error)}</Alert>}
      {action.error && <Alert tone="error">{errorMessage(action.error)}</Alert>}
      {action.notice && <Alert tone="success">{action.notice}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="text-2xl">Database Backup</h2>
          {status && (
            <dl className="grid grid-cols-2 gap-3 text-small">
              <dt className="text-muted">Last successful backup</dt>
              <dd>{status.lastSuccessful ? when(status.lastSuccessful.completedAt) : 'None yet'}</dd>
              <dt className="text-muted">Backup tool</dt>
              <dd>{status.toolAvailable ? (status.toolVersion ?? 'Available') : 'Not installed on the server'}</dd>
              <dt className="text-muted">Restore</dt>
              <dd>{canRestore ? 'Enabled' : 'Disabled on this server'}</dd>
            </dl>
          )}
          {status && !status.toolAvailable && (
            <Alert tone="warning">The server cannot find pg_dump. Install PostgreSQL client tools or set BACKUP_PG_DUMP_PATH.</Alert>
          )}
          <Button className="self-start" onClick={startBackup} loading={action.busy || status?.running}
            disabled={!status?.toolAvailable || status?.running}>
            {status?.running ? 'Backup in progress' : 'Create Backup'}
          </Button>
        </Card>
        <DataExportPanel />
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="text-2xl">Backup History</h2>
        {state.backups.length === 0 ? (
          <EmptyState title="No backups yet" description="Create your first backup to keep a copy of the shop data." />
        ) : (
          <div className="overflow-x-auto rounded-card border border-border">
            <table className="w-full min-w-[720px] text-left text-small">
              <thead className="bg-cream text-caption uppercase tracking-wide text-muted">
                <tr>
                  <th className="p-3">Backup</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Created</th>
                  <th className="p-3">Size</th>
                  <th className="p-3">Status</th>
                  <th className="p-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pagedBackups.map((b) => (
                  <tr key={b.reference} className="border-t border-border align-top">
                    <td className="p-3 font-mono text-caption text-ink">
                      {b.reference}
                      {b.lastRestoredAt && <span className="block font-sans text-muted">Restored {when(b.lastRestoredAt)}</span>}
                    </td>
                    <td className="p-3">{TRIGGER_LABEL[b.trigger] ?? b.trigger}</td>
                    <td className="p-3 text-muted">{when(b.completedAt ?? b.startedAt)}</td>
                    <td className="p-3">{formatSize(b.sizeBytes)}</td>
                    <td className="p-3">
                      <StatusBadge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status] ?? b.status}</StatusBadge>
                      {b.failureReason && <span className="mt-1 block text-caption text-danger">{b.failureReason}</span>}
                    </td>
                    <td className="p-3">
                      {b.status === 'CREATED' && (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="secondary" onClick={() => download(b.reference)} disabled={action.busy}>Download</Button>
                          {canRestore && (
                            <Button size="sm" variant="ghost" className="text-danger" onClick={() => setRestoring(b)} disabled={action.busy || status?.running}>
                              Restore
                            </Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {backupTotalPages > 1 && (
          <div className="mt-4 flex justify-end gap-2">
            <Button size="sm" variant="secondary" disabled={backupPage === 0} onClick={() => setBackupPage(backupPage - 1)}>Previous</Button>
            <Button size="sm" variant="secondary" disabled={backupPage + 1 >= backupTotalPages} onClick={() => setBackupPage(backupPage + 1)}>Next</Button>
          </div>
        )}
      </Card>

      <RestoreDialog
        backup={restoring}
        onClose={() => setRestoring(null)}
        onRestored={() => {
          setRestoring(null)
          endSession(false)
          navigate(PATHS.OWNER_LOGIN, { replace: true })
        }}
      />
    </div>
  )
}

function RestoreDialog({ backup, onClose, onRestored }) {
  const [confirmation, setConfirmation] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState({ busy: false, error: null })
  const expected = backup ? `RESTORE ${backup.reference}` : ''

  function close() {
    if (status.busy) return
    setConfirmation('')
    setPassword('')
    setStatus({ busy: false, error: null })
    onClose()
  }

  async function submit(event) {
    event.preventDefault()
    setStatus({ busy: true, error: null })
    try {
      await restoreBackup(backup.reference, { confirmation: confirmation.trim(), currentPassword: password })
      setConfirmation('')
      setPassword('')
      setStatus({ busy: false, error: null })
      onRestored()
    } catch (error) {
      setStatus({ busy: false, error })
    }
  }

  return (
    <Dialog open={Boolean(backup)} onClose={close} title="Restore this backup?">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Alert tone="error" title="This replaces all current shop data">
          Orders, customers and settings created after {backup && when(backup.completedAt)} will be lost. A safety backup is
          taken first, and everyone, including you, is signed out afterwards.
        </Alert>
        {status.error && <Alert tone="error">{errorMessage(status.error)}</Alert>}
        <TextField label={`Type ${expected} to confirm`} value={confirmation} autoComplete="off"
          onChange={(e) => setConfirmation(e.target.value)} required />
        <PasswordField label="Your current password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} required />
        <div className="flex gap-3">
          <Button type="submit" variant="danger" loading={status.busy} disabled={confirmation.trim() !== expected || !password}>
            {status.busy ? 'Restoring' : 'Restore Backup'}
          </Button>
          <Button type="button" variant="ghost" onClick={close} disabled={status.busy}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  )
}
