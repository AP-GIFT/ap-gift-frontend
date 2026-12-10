import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { Alert, Button, Card, PasswordField, TextField } from '../../../components/ui'
import { ROLES } from '../../../constants/roles.js'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { isValidEmail } from '../../../utils/phone.js'
import { authOwnerArt } from '../../../assets/illustrations/index.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'
import { safeReturnPath } from '../utils/navigation.js'

/** A01 Owner Login. Owners are provisioned on the server; there is no owner sign-up. */
export default function OwnerLoginPage() {
  const { status, user, login, logout, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const next = safeReturnPath(location.state?.from, PATHS.OWNER_ROOT)
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submit, setSubmit] = useState({ loading: false, error: null })

  if (status === 'authenticated' && user.role === ROLES.OWNER) return <Navigate to={next.startsWith('/owner') ? next : PATHS.OWNER_ROOT} replace />

  async function onSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!isValidEmail(form.identifier)) nextErrors.identifier = 'Enter a valid owner email address.'
    if (!form.password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSubmit({ loading: true, error: null })
    try {
      const signedIn = await login({ identifier: form.identifier.trim(), password: form.password })
      if (signedIn.role !== ROLES.OWNER) {
        await logout()
        setSubmit({ loading: false, error: { message: 'This account does not have owner access. Use the customer login instead.' } })
        return
      }
      navigate(next.startsWith('/owner') ? next : PATHS.OWNER_ROOT, { replace: true })
    } catch (error) {
      setErrors(fieldErrorMap(error))
      setSubmit({ loading: false, error })
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-cream px-4 py-10 lg:justify-end lg:px-16">
      <img src={authOwnerArt} alt="" aria-hidden="true" className="absolute inset-0 size-full object-cover" />
      <div aria-hidden="true" className="absolute inset-0 bg-cream/40 lg:bg-linear-to-l lg:from-cream/80 lg:via-cream/30 lg:to-transparent" />
      <Card className="relative flex w-full max-w-md flex-col gap-5 shadow-lg">
        <div>
          <p className="text-caption font-semibold uppercase tracking-wide text-gold">Owner dashboard</p>
          <h1 className="mt-2 text-4xl">AP Gift Admin</h1>
          <p className="mt-2 text-small text-muted">Sign in to manage orders, products and shop settings.</p>
        </div>
        {sessionExpired && <Alert tone="warning" title="Your session has ended">Please sign in again.</Alert>}
        {status === 'authenticated' && user.role !== ROLES.OWNER && (
          <Alert tone="warning">You are signed in as a customer. Signing in here switches to the owner account.</Alert>
        )}
        {submit.error && <Alert tone="error">{errorMessage(submit.error)}</Alert>}
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <TextField label="Email address" type="email" autoComplete="username" value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })} error={errors.identifier} required />
          <PasswordField label="Password" autoComplete="current-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} required />
          <Button type="submit" loading={submit.loading}>{submit.loading ? 'Signing in' : 'Sign In'}</Button>
        </form>
        <div className="flex flex-wrap justify-between gap-3 text-label">
          <Link to={PATHS.FORGOT_PASSWORD} className="text-rose hover:underline">Forgot password</Link>
          <Link to={PATHS.HOME} className="text-muted hover:text-rose">Back to the shop</Link>
        </div>
      </Card>
    </main>
  )
}
