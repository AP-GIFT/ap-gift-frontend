import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, SelectField, Spinner, TextArea, TextField } from '../../../components/ui'
import { fetchCategories } from '../../catalog/api/catalogApi.js'
import * as cartApi from '../api/cartApi.js'
import QuantityStepper from '../components/QuantityStepper.jsx'
import ReferenceImageUpload from '../components/ReferenceImageUpload.jsx'
import StateNotice from '../components/StateNotice.jsx'
import { useCart } from '../context/cartContext.js'

const EMPTY = { itemName: '', categoryId: '', quantity: 1, preferences: '', description: '', budget: '', notes: '' }

function findRequest(cart, itemId) {
  for (const request of cart?.customRequests ?? []) {
    if (request.specialRequest?.itemId === itemId) return request.specialRequest
    const inBox = request.giftBox?.specialItems.find((s) => s.itemId === itemId)
    if (inBox) return inBox
  }
  return null
}

/** C05.5 Special Item Request: added to the gift box (?box=) or the cart as a pending quotation request. */
export default function SpecialRequestPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const cart = useCart()
  const boxId = params.get('box')
  const itemId = Number(params.get('item')) || null
  const [categories, setCategories] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [image, setImage] = useState(null)
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [loadedFor, setLoadedFor] = useState(null)

  useEffect(() => {
    fetchCategories().then(setCategories, () => setCategories([]))
  }, [])

  const existing = itemId ? findRequest(cart.cart, itemId) : null
  if (existing && loadedFor !== itemId) {
    setLoadedFor(itemId)
    setForm({
      itemName: existing.itemName, categoryId: String(existing.categoryId ?? ''), quantity: existing.quantity,
      preferences: existing.preferences ?? '', description: existing.description ?? '', budget: existing.budget ?? '', notes: existing.notes ?? '',
    })
    setImage(existing.referenceImage)
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!form.itemName.trim()) found.itemName = 'Name the item you would like us to source.'
    if (!form.categoryId) found.categoryId = 'Choose the closest category.'
    if (form.description.trim().length < 10) found.description = 'Describe the item in at least 10 characters.'
    if (form.budget && !/^\d+(\.\d{1,2})?$/.test(String(form.budget).trim())) found.budget = 'Enter an amount such as 2500 or 2500.00.'
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    setFailure(null)
    const body = {
      giftBoxId: boxId ? Number(boxId) : null,
      itemName: form.itemName.trim(),
      categoryId: Number(form.categoryId),
      quantity: form.quantity,
      preferences: form.preferences.trim() || null,
      description: form.description.trim(),
      budget: form.budget ? String(form.budget).trim() : null,
      notes: form.notes.trim() || null,
      referenceImageId: image?.id ?? null,
    }
    try {
      const result = itemId ? await cartApi.updateSpecialRequest(itemId, body) : await cartApi.addSpecialRequest(body)
      cart.setCart(result)
      setDone(true)
    } catch (err) {
      setFailure(err)
    } finally {
      setBusy(false)
    }
  }

  if (cart.disabled) return <Alert tone="info">The owner account cannot send special requests.</Alert>
  if (itemId && !cart.cart) return <div className="flex justify-center py-24"><Spinner label="Loading your request" /></div>
  const back = boxId ? `/gift-box?box=${boxId}` : itemId ? '/cart' : '/gift-box'

  return (
    <div>
      <nav aria-label="Breadcrumb" className="text-caption text-muted">
        <Link to="/" className="hover:text-rose">Home</Link> / <Link to="/gift-box" className="hover:text-rose">Build a Gift Box</Link> / Special Item Request
      </nav>
      <h1 className="mt-6 text-4xl md:text-5xl">A little out of the ordinary?</h1>
      <p className="mt-3 text-body text-muted">Tell us what you’re hoping to find. We’ll check sourcing, fit and delivery before anything is confirmed.</p>

      {done ? (
        <StateNotice tone="success" title={itemId ? 'Special request updated' : 'Special request added'} className="mt-8"
          action={<div className="flex gap-4"><Button size="sm" onClick={() => navigate(back)}>{boxId ? 'Back to your gift box' : 'Back'}</Button><Link to="/cart" className="text-button text-rose underline">View Cart</Link></div>}>
          It appears {boxId ? 'in your box' : 'in your cart'} as a pending quotation item, not as a confirmed purchase.
        </StateNotice>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
          <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-card bg-surface p-5 md:p-6">
            <h2 className="font-display text-2xl">Tell us about your special item</h2>
            {Object.keys(errors).length > 0 && <StateNotice tone="warning" title="A little more information, please">Complete the required fields before continuing.</StateNotice>}
            <TextField label="Requested item name" required maxLength={120} placeholder="e.g. Pastel music box" hint="Name the item you would like us to source." value={form.itemName} error={errors.itemName} onChange={set('itemName')} />
            <div className="grid gap-4 md:grid-cols-[1fr_auto]">
              {categories === null ? <Spinner label="Loading categories" /> : (
                <SelectField label="Product category" required value={form.categoryId} error={errors.categoryId} onChange={set('categoryId')}
                  options={[{ value: '', label: 'Choose a category' }, ...categories.map((c) => ({ value: String(c.id), label: c.name }))]} />
              )}
              <div>
                <span className="text-label">Quantity <span className="text-rose">*</span></span>
                <QuantityStepper className="mt-2" value={form.quantity} max={20} onChange={(q) => setForm((f) => ({ ...f, quantity: q }))} />
              </div>
            </div>
            <TextField label="Preferred colour or size (optional)" maxLength={200} hint="Preferences are checked with the supplier." value={form.preferences} onChange={set('preferences')} />
            <TextArea label="Description of requested item" required rows={3} maxLength={1000} hint="Mention any must-have features or alternatives you would accept." value={form.description} error={errors.description} onChange={set('description')} />
            <ReferenceImageUpload value={image} onChange={setImage} />
            <TextField label="Estimated customer budget (LKR, optional)" inputMode="decimal" hint="Budget guidance only, not a confirmed item price." value={form.budget} error={errors.budget} onChange={set('budget')} />
            <TextArea label="Additional notes (optional)" rows={3} maxLength={1000} hint="We will review feasibility with you." value={form.notes} onChange={set('notes')} />
            {failure && <Alert tone="error">{failure.message}</Alert>}
            <div className="flex gap-3">
              <Link to={back} className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Cancel</Link>
              <Button type="submit" disabled={busy}>{busy ? 'Saving…' : itemId ? 'Save Request' : 'Add Special Request'}</Button>
            </div>
          </form>
          <aside className="h-fit rounded-card bg-rose-pale p-5">
            <p className="font-display text-2xl text-rose">We’ll look into it, with care.</p>
            <p className="mt-3 text-small">We will check whether your requested item can be sourced. Availability, price and delivery will be confirmed by the owner.</p>
            <p className="mt-3 text-caption text-muted">A special item is added to your draft box as a pending quotation request, not as a confirmed purchase.</p>
            <p className="mt-3 text-caption text-muted">Minimum 3 working days. Unavailable delivery dates are shown when you choose a date. The owner confirms sourcing and delivery feasibility.</p>
            <p className="mt-3 text-caption text-muted">No login needed to add a request. Login or register before checkout.</p>
          </aside>
        </div>
      )}
    </div>
  )
}
