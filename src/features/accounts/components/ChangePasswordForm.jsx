import { useState } from 'react'
import { Alert, Button, PasswordField } from '../../../components/ui'
import { passwordProblem } from '../../../utils/phone.js'
import { changePassword } from '../api/accountApi.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'

/** Change password (C16 and owner Account Settings). Other sessions are signed out by the server. */
export default function ChangePasswordForm() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: false, error: null, done: false })

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  async function submit(event) {
    event.preventDefault()
    const next = {}
    if (!form.currentPassword) next.currentPassword = 'Enter your current password.'
    const problem = passwordProblem(form.newPassword)
    if (problem) next.newPassword = problem
    if (form.newPassword !== form.confirm) next.confirm = 'The passwords do not match.'
    setErrors(next)
    if (Object.keys(next).length) return
    setStatus({ saving: true, error: null, done: false })
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword })
      setForm({ currentPassword: '', newPassword: '', confirm: '' })
      setStatus({ saving: false, error: null, done: true })
    } catch (error) {
      setErrors(fieldErrorMap(error))
      setStatus({ saving: false, error, done: false })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-md flex-col gap-5">
      {status.done && (
        <Alert tone="success" title="Password changed">
          Your other devices have been signed out. This device stays signed in.
        </Alert>
      )}
      {status.error && <Alert tone="error">{errorMessage(status.error)}</Alert>}
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        value={form.currentPassword}
        onChange={set('currentPassword')}
        error={errors.currentPassword}
        required
      />
      <PasswordField
        label="New password"
        autoComplete="new-password"
        hint="At least 8 characters with a letter and a digit."
        value={form.newPassword}
        onChange={set('newPassword')}
        error={errors.newPassword}
        required
      />
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={form.confirm}
        onChange={set('confirm')}
        error={errors.confirm}
        required
      />
      <div>
        <Button type="submit" loading={status.saving}>
          Update Password
        </Button>
      </div>
    </form>
  )
}
