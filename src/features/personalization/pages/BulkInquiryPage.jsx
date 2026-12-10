import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert, Button, Dialog, SelectField, Spinner, StatusBadge, TextArea, TextField } from '../../../components/ui'
import { useAuth } from '../../../hooks/useAuth.js'
import { cn } from '../../../utils/cn.js'
import { isSriLankanPhone, isValidEmail } from '../../../utils/phone.js'
import { fetchCategories } from '../../catalog/api/catalogApi.js'
import * as cartApi from '../api/cartApi.js'
import ReferenceImageUpload from '../components/ReferenceImageUpload.jsx'
import StateNotice from '../components/StateNotice.jsx'
import { money } from '../utils/cartFormat.js'

const EMPTY = { organizationName: '', contactEmail: '', contactPhone: '', categoryId: '', requestedProducts: '', quantity: '', preferredDate: '', deliveryArea: '', budget: '', requirements: '' }

function nextDays(from, count) {
  const days = []
  const start = new Date(`${from}T00:00:00`)
  for (let i = 0; i < count; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    days.push(d)
  }
  return days
}
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** C05.6 Bulk Purchase Inquiry: drafts for guests, submission after login, no automatic pricing. */
export default function BulkInquiryPage() {
  const { status, user } = useAuth()
  const [params, setParams] = useSearchParams()
  const editId = params.get('id')
  const [rules, setRules] = useState(null)
  const [categories, setCategories] = useState([])
  const [list, setList] = useState([])
  const [form, setForm] = useState(EMPTY)
  const [image, setImage] = useState(null)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)
  const [loginPrompt, setLoginPrompt] = useState(false)
  const [loadedId, setLoadedId] = useState(null)
  const signedIn = status === 'authenticated'

  useEffect(() => {
    Promise.all([cartApi.getBulkRules(), fetchCategories(), cartApi.listBulkInquiries()]).then(
      ([r, c, l]) => {
        setRules(r)
        setCategories(c)
        setList(l)
      },
      setFailure,
    )
  }, [status])

  const current = list.find((i) => i.id === editId) ?? null
  if (current && loadedId !== current.id && current.status === 'DRAFT') {
    setLoadedId(current.id)
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, current[k] == null ? '' : String(current[k])])))
    setImage(current.referenceImage)
  }
  const days = useMemo(() => (rules ? nextDays(rules.earliestPreferredDate, 7) : []), [rules])
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const body = () => ({
    organizationName: form.organizationName.trim() || null,
    contactEmail: form.contactEmail.trim() || null,
    contactPhone: form.contactPhone.trim() || null,
    categoryId: form.categoryId ? Number(form.categoryId) : null,
    requestedProducts: form.requestedProducts.trim() || null,
    quantity: form.quantity ? Number(form.quantity) : null,
    preferredDate: form.preferredDate || null,
    deliveryArea: form.deliveryArea.trim() || null,
    budget: form.budget ? String(form.budget).trim() : null,
    requirements: form.requirements.trim() || null,
    referenceImageId: image?.id ?? null,
  })

  const validate = (forSubmit) => {
    const found = {}
    if (form.contactEmail.trim() && !isValidEmail(form.contactEmail)) found.contactEmail = 'Enter a valid email address.'
    if (form.contactPhone.trim() && !isSriLankanPhone(form.contactPhone)) found.contactPhone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
    if (form.budget && !/^\d+(\.\d{1,2})?$/.test(String(form.budget).trim())) found.budget = 'Enter an amount such as 50000.'
    if (forSubmit) {
      for (const [k, label] of [['organizationName', 'Name'], ['contactEmail', 'Email'], ['contactPhone', 'Phone'], ['categoryId', 'Category'], ['requestedProducts', 'Requested products'], ['quantity', 'Quantity'], ['preferredDate', 'Preferred date'], ['deliveryArea', 'Delivery area']]) {
        if (!String(form[k]).trim()) found[k] = `${label} is required.`
      }
      if (form.quantity && rules && Number(form.quantity) < rules.minimumQuantity) found.quantity = `Bulk inquiries start at ${rules.minimumQuantity} items.`
      if (form.preferredDate && rules && form.preferredDate < rules.earliestPreferredDate) found.preferredDate = `Choose ${rules.earliestPreferredDate} or later.`
      if (form.preferredDate && rules && !rules.sundayDeliveries && new Date(`${form.preferredDate}T00:00:00`).getDay() === 0) found.preferredDate = 'Sundays are unavailable.'
    }
    setErrors(found)
    return Object.keys(found).length === 0
  }

  const save = async () => {
    const saved = current ? await cartApi.updateBulkInquiry(current.id, body()) : await cartApi.createBulkInquiry(body())
    setList((l) => [saved, ...l.filter((i) => i.id !== saved.id)])
    setLoadedId(saved.id)
    setParams({ id: saved.id }, { replace: true })
    return saved
  }

  const act = async (forSubmit) => {
    setFailure(null)
    setMessage(null)
    if (!validate(forSubmit)) return
    if (forSubmit && !signedIn) {
      setBusy(true)
      try {
        await save()
        setLoginPrompt(true)
      } catch (e) {
        setFailure(e)
      } finally {
        setBusy(false)
      }
      return
    }
    setBusy(true)
    try {
      const saved = await save()
      if (forSubmit) {
        const submitted = await cartApi.submitBulkInquiry(saved.id)
        setList((l) => [submitted, ...l.filter((i) => i.id !== submitted.id)])
        setForm(EMPTY)
        setImage(null)
        setParams({}, { replace: true })
        setMessage(`Inquiry ${submitted.reference} submitted. The owner will review quantities, pricing and delivery with you.`)
      } else {
        setMessage('Draft saved. You can finish it later on this device or after logging in.')
      }
    } catch (e) {
      setFailure(e)
    } finally {
      setBusy(false)
    }
  }

  if (user?.role === 'OWNER') return <Alert tone="info">The owner account cannot send bulk inquiries.</Alert>
  if (!rules) return failure ? <Alert tone="error">{failure.message}</Alert> : <div className="flex justify-center py-24"><Spinner label="Loading" /></div>

  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-caption text-muted"><Link to="/" className="hover:text-rose">Home</Link> / Bulk Purchase Inquiry</nav>
      <h1 className="mt-6 text-4xl md:text-5xl">A bigger occasion. The same thoughtful touch.</h1>
      <p className="mt-3 text-body text-muted">Tell us what you need for your school, workplace or celebration. We’ll review quantities, pricing and delivery with you.</p>
      {message && <StateNotice tone="success" title="Thank you" className="mt-6">{message}</StateNotice>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <form onSubmit={(e) => { e.preventDefault(); act(true) }} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5 md:p-6">
          {!signedIn && <p className="rounded-input bg-rose-pale p-3 text-small text-rose">ⓘ Prepare a draft as a guest. Login or register to submit.</p>}
          {Object.keys(errors).length > 0 && <StateNotice tone="warning" title="A little more information, please">Complete the highlighted fields.</StateNotice>}
          <TextField label="Customer or organization name" required maxLength={120} value={form.organizationName} error={errors.organizationName} onChange={set('organizationName')} />
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Contact email" required type="email" maxLength={254} value={form.contactEmail} error={errors.contactEmail} onChange={set('contactEmail')} />
            <TextField label="Contact phone" required type="tel" maxLength={20} placeholder="077 123 4567" hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.contactPhone} error={errors.contactPhone} onChange={set('contactPhone')} />
          </div>
          <SelectField label="Product category" required value={form.categoryId} error={errors.categoryId} onChange={set('categoryId')}
            options={[{ value: '', label: 'Choose a category' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))]} />
          <TextArea label="Requested products" required rows={3} maxLength={1000} hint="List products or describe what you are looking for." value={form.requestedProducts} error={errors.requestedProducts} onChange={set('requestedProducts')} />
          <TextField label="Required quantity" required type="number" min={rules.minimumQuantity} max={100000} hint={`Bulk inquiries start at ${rules.minimumQuantity} items. This is not a claim of available stock.`} value={form.quantity} error={errors.quantity} onChange={set('quantity')} />
          <TextField label="Preferred delivery date" required type="date" min={rules.earliestPreferredDate} hint="Preferred only. Final delivery feasibility is confirmed by the owner." value={form.preferredDate} error={errors.preferredDate} onChange={set('preferredDate')} />
          <div className="rounded-input bg-cream p-4">
            <p className="text-label">Earliest available dates</p>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {days.map((d) => {
                const value = iso(d)
                const sunday = !rules.sundayDeliveries && d.getDay() === 0
                return (
                  <button key={value} type="button" disabled={sunday} aria-pressed={form.preferredDate === value} onClick={() => setForm((f) => ({ ...f, preferredDate: value }))}
                    className={cn('rounded-input border p-2 text-left text-caption', form.preferredDate === value ? 'border-rose bg-rose-pale text-rose' : 'border-border bg-surface', sunday && 'cursor-not-allowed opacity-50')}>
                    {d.toLocaleDateString('en-LK', { weekday: 'short' })}<br /><span className="text-small">{d.getDate()}</span>{sunday && ' ×'}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-caption text-muted">Minimum {rules.minLeadWorkingDays} working days. {rules.sundayDeliveries ? 'Public' : 'Sundays cannot be selected; public'} holidays and blocked dates are confirmed by the owner.</p>
          </div>
          <TextField label="Delivery area" required maxLength={120} hint="The owner checks whether the requested area can be served." value={form.deliveryArea} error={errors.deliveryArea} onChange={set('deliveryArea')} />
          <TextField label="Optional customer budget (LKR)" inputMode="decimal" hint="Budget guidance only, not a bulk quotation or automatic discount." value={form.budget} error={errors.budget} onChange={set('budget')} />
          <TextArea label="Additional requirements (optional)" rows={3} maxLength={1000} hint="Share any important packing or timing requirements." value={form.requirements} onChange={set('requirements')} />
          <ReferenceImageUpload value={image} onChange={setImage} />
          {failure && <Alert tone="error">{failure.message}</Alert>}
          <div className="flex flex-wrap gap-3">
            <Link to="/" className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Cancel</Link>
            <Button type="button" variant="secondary" onClick={() => act(false)} disabled={busy}>Save Draft</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Submit Bulk Inquiry'}</Button>
          </div>
        </form>
        <aside className="flex h-fit flex-col gap-4">
          <div className="rounded-card bg-rose-pale p-5">
            <p className="font-display text-2xl text-rose">Gifting, on a bigger scale.</p>
            <p className="mt-3 text-small">Bulk order prices and availability will be confirmed by the owner.</p>
            <p className="mt-3 text-caption text-muted">Your inquiry is not an order confirmation. No automatic bulk discount is calculated. Any quotation or revision must be accepted before a custom order is confirmed.</p>
          </div>
          {list.length > 0 && (
            <div className="rounded-card bg-surface p-5">
              <p className="text-label">Your inquiries</p>
              <ul className="mt-3 flex flex-col gap-3">
                {list.map((i) => (
                  <li key={i.id} className="flex items-start justify-between gap-2 text-small">
                    <div>
                      <p>{i.reference ?? 'Draft'} · {i.organizationName ?? 'Untitled'}</p>
                      <p className="text-caption text-muted">{i.quantity ?? '—'} items{i.budget ? ` · budget ${money(i.budget)}` : ''}</p>
                    </div>
                    {i.status === 'DRAFT' ? (
                      <button type="button" className="text-caption text-rose underline" onClick={() => { setLoadedId(null); setParams({ id: i.id }) }}>Edit</button>
                    ) : <StatusBadge tone="info">Submitted</StatusBadge>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
      <p className="mt-8 text-caption text-muted">Login or registration is required before final inquiry submission. Minimum delivery lead time is 3 working days; available delivery days are confirmed by the owner.</p>

      <Dialog open={loginPrompt} onClose={() => setLoginPrompt(false)} title="Login required">
        <p className="text-small">Your draft is saved. Please log in or register to submit it; the draft stays with you.</p>
        <div className="mt-6 flex justify-end gap-3">
          <Link to={`/register?next=${encodeURIComponent(`/bulk-inquiry?id=${editId ?? ''}`)}`} className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Register</Link>
          <Link to={`/login?next=${encodeURIComponent(`/bulk-inquiry?id=${editId ?? ''}`)}`} className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">Login</Link>
        </div>
      </Dialog>
    </div>
  )
}
