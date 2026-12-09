import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Spinner, TextArea, TextField } from '../../../components/ui'
import { isSriLankanPhone } from '../../../utils/phone.js'
import {
  fetchBusinessProfile,
  fileUrl,
  removeBusinessLogo,
  updateBusinessProfile,
  uploadBusinessLogo,
} from '../api/businessApi.js'
import { invalidateBusinessInfo } from '../hooks/useBusinessInfo.js'
import { errorMessage, fieldErrorMap } from '../utils/errors.js'

const FIELDS = ['businessName', 'description', 'shopAddress', 'contactPhone', 'whatsappNumber', 'email', 'facebookUrl', 'instagramUrl', 'openingHours']
const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const LOGO_MAX = 2 * 1024 * 1024

function toForm(profile) {
  return Object.fromEntries(FIELDS.map((f) => [f, profile[f] ?? '']))
}

function validate(form) {
  const errors = {}
  if (!form.businessName.trim()) errors.businessName = 'Enter the business name.'
  if (!form.shopAddress.trim()) errors.shopAddress = 'Enter the shop address.'
  for (const f of ['contactPhone', 'whatsappNumber']) {
    if (form[f].trim() && !isSriLankanPhone(form[f])) errors[f] = 'Enter a valid Sri Lankan phone number.'
  }
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address.'
  for (const f of ['facebookUrl', 'instagramUrl']) {
    if (form[f].trim() && !/^https:\/\/\S+$/.test(form[f].trim())) errors[f] = 'Use a full https:// link.'
  }
  return errors
}

/** A14 Business Profile tab: public contact details and logo, with a live storefront preview. */
export default function BusinessProfileForm() {
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(null)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ loading: true, saving: false, logoBusy: false, error: null, notice: null })
  const fileInput = useRef(null)

  useEffect(() => {
    fetchBusinessProfile()
      .then((p) => {
        setProfile(p)
        setForm(toForm(p))
        setStatus((s) => ({ ...s, loading: false }))
      })
      .catch((error) => setStatus((s) => ({ ...s, loading: false, error })))
  }, [])

  const set = (field) => (event) => setForm((f) => ({ ...f, [field]: event.target.value }))

  function applied(p, notice) {
    setProfile(p)
    setForm(toForm(p))
    invalidateBusinessInfo()
    setStatus((s) => ({ ...s, saving: false, logoBusy: false, error: null, notice }))
  }

  async function save(event) {
    event.preventDefault()
    const nextErrors = validate(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setStatus((s) => ({ ...s, saving: true, error: null, notice: null }))
    try {
      const body = Object.fromEntries(FIELDS.map((f) => [f, form[f].trim() || null]))
      applied(await updateBusinessProfile({ ...body, version: profile.version }), 'Business profile saved. The storefront now shows these details.')
    } catch (error) {
      setErrors(fieldErrorMap(error))
      setStatus((s) => ({ ...s, saving: false, error }))
    }
  }

  async function onLogoChosen(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!LOGO_TYPES.includes(file.type) || file.size > LOGO_MAX) {
      setStatus((s) => ({ ...s, error: { message: 'Choose a PNG, JPEG or WebP image of 2 MB or less.' }, notice: null }))
      return
    }
    setStatus((s) => ({ ...s, logoBusy: true, error: null, notice: null }))
    try {
      applied(await uploadBusinessLogo(file), 'Logo updated.')
    } catch (error) {
      setStatus((s) => ({ ...s, logoBusy: false, error }))
    }
  }

  async function removeLogo() {
    setStatus((s) => ({ ...s, logoBusy: true, error: null, notice: null }))
    try {
      applied(await removeBusinessLogo(), 'Logo removed.')
    } catch (error) {
      setStatus((s) => ({ ...s, logoBusy: false, error }))
    }
  }

  if (status.loading) return <Spinner label="Loading business profile" />
  if (!form) return <Alert tone="error">{errorMessage(status.error)}</Alert>

  const logo = fileUrl(profile.logoUrl)

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <form onSubmit={save} noValidate className="grid gap-4 md:grid-cols-2">
        {status.error && <Alert tone="error" className="md:col-span-2">{errorMessage(status.error)}</Alert>}
        {status.notice && <Alert tone="success" className="md:col-span-2">{status.notice}</Alert>}
        <div className="flex items-center gap-4 md:col-span-2">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-card border border-border bg-cream">
            {logo ? <img src={logo} alt="Business logo" className="h-full w-full object-contain" /> : <span className="text-caption text-muted">No logo</span>}
          </div>
          <div className="flex flex-col gap-2">
            <input ref={fileInput} type="file" accept={LOGO_TYPES.join(',')} className="sr-only" onChange={onLogoChosen} aria-label="Upload logo" />
            <div className="flex gap-2">
              <Button type="button" size="sm" variant="secondary" loading={status.logoBusy} onClick={() => fileInput.current?.click()}>
                {logo ? 'Replace Logo' : 'Upload Logo'}
              </Button>
              {logo && <Button type="button" size="sm" variant="ghost" onClick={removeLogo} disabled={status.logoBusy}>Remove</Button>}
            </div>
            <p className="text-caption text-muted">PNG, JPEG or WebP, up to 2 MB.</p>
          </div>
        </div>
        <TextField label="Business name" value={form.businessName} onChange={set('businessName')} error={errors.businessName} required maxLength={120} />
        <TextField label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
        <TextArea className="md:col-span-2" label="Short description" rows={3} maxLength={500} value={form.description} onChange={set('description')} error={errors.description} />
        <TextArea className="md:col-span-2" label="Shop address" rows={2} maxLength={300} value={form.shopAddress} onChange={set('shopAddress')} error={errors.shopAddress} required />
        <TextField label="Contact phone" type="tel" value={form.contactPhone} onChange={set('contactPhone')} error={errors.contactPhone} />
        <TextField label="WhatsApp number" type="tel" value={form.whatsappNumber} onChange={set('whatsappNumber')} error={errors.whatsappNumber} />
        <TextField label="Facebook page" placeholder="https://facebook.com/..." value={form.facebookUrl} onChange={set('facebookUrl')} error={errors.facebookUrl} />
        <TextField label="Instagram" placeholder="https://instagram.com/..." value={form.instagramUrl} onChange={set('instagramUrl')} error={errors.instagramUrl} />
        <TextArea className="md:col-span-2" label="Opening hours" rows={2} maxLength={300} placeholder="Mon to Sat, 9.00 AM to 6.00 PM" value={form.openingHours} onChange={set('openingHours')} error={errors.openingHours} />
        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <Button type="submit" loading={status.saving}>Save Changes</Button>
          {profile.updatedAt && (
            <span className="text-caption text-muted">
              Last updated {new Date(profile.updatedAt).toLocaleString()}{profile.updatedBy ? ` by ${profile.updatedBy}` : ''}
            </span>
          )}
        </div>
      </form>
      <aside aria-label="Storefront preview" className="flex flex-col gap-3 self-start rounded-card bg-ink p-5 text-white">
        <p className="text-caption uppercase tracking-wide text-white/60">Storefront footer preview</p>
        <p className="font-display text-2xl">{form.businessName || 'Business name'}</p>
        {form.description && <p className="text-small text-white/80">{form.description}</p>}
        <p className="whitespace-pre-line text-small text-white/80">{form.shopAddress}</p>
        {form.contactPhone && <p className="text-small">{form.contactPhone}</p>}
        {form.email && <p className="text-small">{form.email}</p>}
        {form.openingHours && <p className="whitespace-pre-line text-caption text-white/60">{form.openingHours}</p>}
      </aside>
    </div>
  )
}
