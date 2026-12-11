import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, Button, PasswordField, StatusBadge, TextField } from '../../../components/ui'
import { ROLES } from '../../../constants/roles.js'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { formatPhone, isSriLankanPhone, isValidEmail, normalizePhone } from '../../../utils/phone.js'
import { updateProfile } from '../api/accountApi.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'

/** Personal information (C16) and owner account settings (A14). */
export default function ProfileForm() {
  const { user, updateUser } = useAuth()
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email,
    phone: formatPhone(user.phone),
    currentPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ saving: false, error: null, saved: false })

  const set = (field) => (event) => {
    const value = event.target.value
    setForm((f) => ({ ...f, [field]: value }))
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
  }
  const normalizedName = form.fullName.trim().replace(/\s+/g, ' ')
  const nameChanged = normalizedName !== user.fullName
  const emailChanged = form.email.trim().toLowerCase() !== user.email
  const normalizedPhone = normalizePhone(form.phone)
  const phoneChanged = normalizedPhone !== null && normalizedPhone !== user.phone
  const phoneInputDirty = form.phone.trim() !== formatPhone(user.phone) && normalizedPhone !== user.phone
  const needsPassword = emailChanged || phoneChanged
  const hasChanges = nameChanged || emailChanged || phoneChanged || phoneInputDirty

  function resetForm() {
    setForm({
      fullName: user.fullName,
      email: user.email,
      phone: formatPhone(user.phone),
      currentPassword: '',
    })
    setErrors({})
    setStatus({ saving: false, error: null, saved: false })
  }

  async function submit(event) {
    event.preventDefault()
    if (!hasChanges) return
    const next = {}
    if (normalizedName.length < 2) next.fullName = 'Enter your full name.'
    if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.'
    if (!isSriLankanPhone(form.phone)) next.phone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
    if (needsPassword && !form.currentPassword) next.currentPassword = 'Enter your current password to confirm.'
    setErrors(next)
    if (Object.keys(next).length) return
    setStatus({ saving: true, error: null, saved: false })
    try {
      const body = { fullName: normalizedName }
      if (emailChanged) body.email = form.email.trim()
      if (phoneChanged) body.phone = form.phone
      if (needsPassword) body.currentPassword = form.currentPassword
      const updated = await updateProfile(body)
      updateUser(updated)
      setForm({ fullName: updated.fullName, email: updated.email, phone: formatPhone(updated.phone), currentPassword: '' })
      setStatus({ saving: false, error: null, saved: true })
    } catch (error) {
      const map = fieldErrorMap(error)
      if (error.code === 'EMAIL_ALREADY_REGISTERED') map.email = error.message
      if (error.code === 'PHONE_ALREADY_REGISTERED' || error.code === 'INVALID_PHONE') map.phone = error.message
      if (error.code === 'CURRENT_PASSWORD_REQUIRED' || error.code === 'CURRENT_PASSWORD_INCORRECT') {
        map.currentPassword = error.message
      }
      setErrors(map)
      setStatus({ saving: false, error, saved: false })
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-5">
      {status.saved && <Alert tone="success" title="Profile updated" />}
      {status.error && <Alert tone="error">{errorMessage(status.error)}</Alert>}
      <TextField label="Full name" autoComplete="name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} required />
      <TextField label="Email address" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
      <div className="flex flex-col gap-2">
        <TextField label="Mobile number" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} error={errors.phone} required />
        <div className="flex items-center gap-3">
          {user.phoneVerified ? (
            <StatusBadge tone="success">Verified</StatusBadge>
          ) : (
            <>
              <StatusBadge tone="warning">Not verified</StatusBadge>
              {user.role === ROLES.CUSTOMER && (
                <Link to={PATHS.VERIFY_PHONE} className="text-label text-rose underline">
                  Verify phone number
                </Link>
              )}
            </>
          )}
        </div>
        {phoneChanged && <p className="text-caption text-muted">A new number must be verified again.</p>}
      </div>
      {needsPassword && (
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={set('currentPassword')}
          error={errors.currentPassword}
          required
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={status.saving} disabled={!hasChanges}>
          Save Changes
        </Button>
        {hasChanges && (
          <Button type="button" variant="ghost" onClick={resetForm} disabled={status.saving}>
            Reset
          </Button>
        )}
      </div>
    </form>
  )
}
