import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, Card, PasswordField, TextField } from '../../../components/ui'
import { ROLES } from '../../../constants/roles.js'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { isSriLankanPhone, isValidEmail } from '../../../utils/phone.js'
import { authLoginArt } from '../../../assets/illustrations/index.js'
import PageHeader from '../components/PageHeader.jsx'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'
import { safeReturnPath } from '../utils/navigation.js'

/** C13 Customer Login (also the checkout sign-in variants via ?next=/checkout). */
export default function LoginPage() {
  const { status, user, login, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const next = safeReturnPath(location.state?.from ?? params.get('next'), PATHS.ACCOUNT)
  const forCheckout = next.startsWith('/checkout')

  const [form, setForm] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [submit, setSubmit] = useState({ loading: false, error: null })

  if (status === 'authenticated') {
    return <Navigate to={user.role === ROLES.OWNER ? PATHS.OWNER_ROOT : next} replace />
  }

  async function onSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    const identifier = form.identifier.trim()
    if (!identifier) nextErrors.identifier = 'Enter your email address or mobile number.'
    else if (identifier.includes('@') ? !isValidEmail(identifier) : !isSriLankanPhone(identifier)) {
      nextErrors.identifier = 'Enter a valid email address or phone in 07XXXXXXXX or +947XXXXXXXX format.'
    }
    if (!form.password) nextErrors.password = 'Enter your password.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSubmit({ loading: true, error: null })
    try {
      const signedIn = await login({ identifier: form.identifier.trim(), password: form.password })
      navigate(signedIn.role === ROLES.OWNER ? PATHS.OWNER_ROOT : next, { replace: true })
    } catch (error) {
      setErrors(fieldErrorMap(error))
      setSubmit({ loading: false, error })
    }
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Customer Login' }]}
        eyebrow="Customer login"
        title="Welcome Back"
        intro={
          forCheckout
            ? 'Sign in to continue to checkout. Your cart is kept while you sign in.'
            : 'Sign in to keep your orders and personalized gifts in one place.'
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr] xl:grid-cols-2">
        <div aria-hidden="true" className="relative hidden min-h-[34rem] overflow-hidden rounded-card bg-rose-pale lg:block">
          <img src={authLoginArt} alt="" className="absolute inset-0 size-full object-cover object-[50%_80%]" />
          <div className="relative m-4 inline-block rounded-input bg-rose-pale/70 px-5 py-4 backdrop-blur-sm">
            <p className="font-display text-3xl text-ink">Little gestures. Lasting memories.</p>
            <p className="mt-2 text-small text-muted">Thoughtful gifts, made personal in Sri Lanka.</p>
          </div>
        </div>
        <Card className="flex flex-col gap-5">
          <h2 className="text-2xl">Log in to AP Gift</h2>
          {sessionExpired && (
            <Alert tone="warning" title="Your session has ended">
              Please sign in again.
            </Alert>
          )}
          {submit.error && <Alert tone="error">{errorMessage(submit.error)}</Alert>}
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <TextField
              label="Email address or registered mobile number"
              placeholder="Enter email address or mobile number"
              autoComplete="username"
              value={form.identifier}
              onChange={(e) => setForm({ ...form, identifier: e.target.value })}
              error={errors.identifier}
              required
            />
            <PasswordField
              label="Password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={errors.password}
              required
            />
            <Link to={PATHS.FORGOT_PASSWORD} className="self-start text-label text-rose hover:underline">
              Forgot Password
            </Link>
            <Button type="submit" loading={submit.loading} className="self-start px-10">
              {submit.loading ? 'Signing in' : 'Login'}
            </Button>
          </form>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={PATHS.REGISTER}
              state={{ from: next }}
              className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose hover:bg-rose-pale"
            >
              Create an Account
            </Link>
            <Link to={PATHS.HOME} className="text-label text-rose hover:underline">
              Return to Shopping
            </Link>
          </div>
        </Card>
      </div>
    </>
  )
}
