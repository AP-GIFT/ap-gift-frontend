import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, Card, PasswordField } from '../../../components/ui'
import { PATHS } from '../../../constants/routes.js'
import { passwordProblem } from '../../../utils/phone.js'
import { resetPassword } from '../api/authApi.js'
import PageHeader from '../components/PageHeader.jsx'
import { errorMessage } from '../utils/errors.js'

/** Reads the one-time token from the URL fragment once and removes it from the address bar. */
function readTokenOnce() {
  const match = /(?:^|[#&])token=([A-Za-z0-9_-]+)/.exec(window.location.hash)
  if (match) window.history.replaceState(null, '', window.location.pathname)
  return match ? match[1] : null
}

/** C15 Reset Password and "Password Updated". */
export default function ResetPasswordPage() {
  const [token] = useState(readTokenOnce)
  const [form, setForm] = useState({ newPassword: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [state, setState] = useState({ loading: false, error: null, done: false })

  async function submit(event) {
    event.preventDefault()
    const v = {}
    const problem = passwordProblem(form.newPassword)
    if (problem) v.newPassword = problem
    if (form.newPassword !== form.confirm) v.confirm = 'The passwords do not match.'
    setErrors(v)
    if (Object.keys(v).length) return
    setState({ loading: true, error: null, done: false })
    try {
      await resetPassword({ token, newPassword: form.newPassword })
      setState({ loading: false, error: null, done: true })
    } catch (error) {
      setState({ loading: false, error, done: false })
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Login', to: PATHS.LOGIN }, { label: 'Reset Password' }]}
        eyebrow="Password recovery"
        title={state.done ? 'Password updated.' : 'Choose a new password.'}
      />
      <Card className="max-w-xl">
        {!token ? (
          <Alert tone="error" title="This reset link is incomplete">
            Open the link from your email again, or <Link to={PATHS.FORGOT_PASSWORD} className="underline">request a new one</Link>.
          </Alert>
        ) : state.done ? (
          <div className="flex flex-col gap-5">
            <Alert tone="success">
              Your password has been changed and all devices were signed out for your security.
            </Alert>
            <Link to={PATHS.LOGIN} className="text-label text-rose underline">
              Sign in with your new password
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-5">
            {state.error && (
              <Alert tone="error">
                {errorMessage(state.error)}{' '}
                {state.error.code === 'RESET_TOKEN_INVALID' && (
                  <Link to={PATHS.FORGOT_PASSWORD} className="underline">
                    Request a new link
                  </Link>
                )}
              </Alert>
            )}
            <PasswordField label="New password" autoComplete="new-password" hint="At least 8 characters with a letter and a digit." value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} error={errors.newPassword} required />
            <PasswordField label="Confirm new password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} required />
            <Button type="submit" loading={state.loading} className="self-start">
              Update Password
            </Button>
          </form>
        )}
      </Card>
    </>
  )
}
