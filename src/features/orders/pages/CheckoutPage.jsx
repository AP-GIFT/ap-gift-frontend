import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert, Button, Card, SelectField, Spinner, TextArea, TextField } from '../../../components/ui'
import { useAuth } from '../../../hooks/useAuth.js'
import { formatMoney } from '../../../utils/format.js'
import { isSriLankanPhone, isValidEmail } from '../../../utils/phone.js'
import { fetchAddresses } from '../../accounts/api/accountApi.js'
import {
  DeliveryDatePicker, deliveryDistricts, fetchDeliveryAreas, findDeliveryDistrict, resolveDeliveryArea,
  useDebouncedValue,
} from '../../delivery'
import { PaymentMethodSelector, usePaymentMethods } from '../../finance'
import { getCheckoutDraft } from '../../personalization/api/cartApi.js'
import { useCart } from '../../personalization/context/cartContext.js'
import { placeOrder } from '../api/orderApi.js'
import CheckoutSteps from '../components/CheckoutSteps.jsx'
import { addressText, newCheckoutKey, PAYMENT_METHOD_LABEL } from '../utils/orderFormat.js'

const EMPTY_ADDRESS = { addressLine1: '', addressLine2: '', city: '', district: '', postalCode: '' }

const DELIVERY_ERROR_CODES = ['DELIVERY_AREA_ADDRESS_MISMATCH', 'DELIVERY_DESTINATION_NOT_ELIGIBLE',
  'DELIVERY_AREA_CAKE_RESTRICTED', 'DELIVERY_AREA_NOT_ELIGIBLE', 'DELIVERY_AREA_REQUIRED']

/** Field-level messages for the first step; the backend repeats every rule. */
function validateDetails(form, delivery, hasAddresses, checkedKey) {
  const e = {}
  if (!form.fullName.trim()) e.fullName = 'Enter your full name.'
  if (!isSriLankanPhone(form.phone)) e.phone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
  if (form.email.trim() && !isValidEmail(form.email)) e.email = 'Enter a valid email address.'
  if (!form.sameAsCustomer) {
    if (!form.recipientName.trim()) e.recipientName = 'Enter the recipient’s name.'
    if (!isSriLankanPhone(form.recipientPhone)) e.recipientPhone = 'Use 07XXXXXXXX or +947XXXXXXXX.'
  }
  if (!hasAddresses || form.addressId === 'new') {
    if (!form.address.addressLine1.trim()) e.addressLine1 = 'Enter the address.'
    if (!form.address.city.trim()) e.city = 'Enter the city or town.'
    if (!form.address.district) e.district = 'Choose the district.'
  }
  if (delivery.eligible === false) e.area = delivery.message || 'Delivery is not available to this address.'
  else if (!delivery.areaId || delivery.destinationKey !== checkedKey) {
    e.area = 'We are still checking delivery for this address. Please try again in a moment.'
  }
  if (!delivery.date) e.date = 'Choose a delivery date.'
  return e
}

/**
 * C07 Delivery Details, C08 Payment Method and C09 Review in one page with a progress indicator. Everything the
 * customer typed stays in this page's state, so a failed submission never clears the form.
 */
export default function CheckoutPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const cart = useCart()
  const methods = usePaymentMethods()
  const [draft, setDraft] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [addresses, setAddresses] = useState([])
  const [areas, setAreas] = useState([])
  const [step, setStep] = useState(0)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    fullName: user?.fullName ?? '', phone: user?.phone ?? '', email: user?.email ?? '',
    sameAsCustomer: false, recipientName: '', recipientPhone: '', giftMessage: '',
    addressId: 'new', address: EMPTY_ADDRESS, instructions: '', paymentMethod: '', acceptPolicies: false,
  })
  const [delivery, setDelivery] = useState({})

  const loadDraft = () => getCheckoutDraft().then(setDraft, setLoadError)
  useEffect(() => {
    getCheckoutDraft().then(setDraft, setLoadError)
    Promise.all([fetchDeliveryAreas().catch(() => []), fetchAddresses().catch(() => [])]).then(([areaList, list]) => {
      setAreas(areaList)
      setAddresses(list)
      // Prefer the default saved address, but only addresses the shop delivers to; otherwise start a new one.
      const deliverable = list.filter((a) => resolveDeliveryArea(areaList, a.district, a.city))
      const preferred = deliverable.find((a) => a.isDefault) ?? deliverable[0]
      if (preferred) setForm((f) => ({ ...f, addressId: String(preferred.id) }))
    })
  }, [])

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setAddress = (patch) => setForm((f) => ({ ...f, address: { ...f.address, ...patch } }))

  const savedAddress = addresses.find((a) => String(a.id) === form.addressId)
  const districts = useMemo(() => deliveryDistricts(areas), [areas])
  const districtEntry = findDeliveryDistrict(districts, form.address.district)
  // A district-wide area lets the customer type any town; otherwise only the configured towns can be chosen.
  const freeTextTown = !districtEntry || Boolean(districtEntry.districtWide)
  const typedCity = useDebouncedValue(form.address.city)
  const destination = savedAddress
    ? { district: savedAddress.district ?? '', town: savedAddress.city ?? '' }
    : { district: form.address.district, town: freeTextTown ? typedCity : form.address.city }
  // The address the latest delivery check must match before the customer can continue.
  const currentKey = savedAddress
    ? `${destination.district.trim()}|${destination.town.trim()}`
    : `${form.address.district.trim()}|${form.address.city.trim()}`
  const standard = useMemo(() => draft?.standardItems ?? [], [draft])
  const custom = useMemo(() => draft?.customRequests ?? [], [draft])
  const mixed = standard.length > 0 && custom.length > 0
  const variantIds = useMemo(() => {
    const ids = standard.map((l) => l.variantId)
    custom.forEach((r) => {
      if (r.product?.variantId) ids.push(r.product.variantId)
      r.giftBox?.items.forEach((l) => ids.push(l.variantId))
    })
    return [...new Set(ids)]
  }, [standard, custom])

  const payload = useMemo(() => ({
    cartRevision: draft?.cartRevision,
    customer: { fullName: form.fullName.trim(), phone: form.phone.trim(), email: form.email.trim() || null },
    recipient: {
      sameAsCustomer: form.sameAsCustomer,
      name: form.sameAsCustomer ? null : form.recipientName.trim(),
      phone: form.sameAsCustomer ? null : form.recipientPhone.trim(),
      giftMessage: form.giftMessage.trim() || null,
    },
    delivery: {
      savedAddressId: savedAddress ? savedAddress.id : null,
      address: savedAddress ? null : { ...form.address, addressLine2: form.address.addressLine2 || null, postalCode: form.address.postalCode || null },
      areaId: delivery.areaId ?? null,
      date: delivery.date ?? null,
      instructions: form.instructions.trim() || null,
    },
    paymentMethod: form.paymentMethod,
    expectedStandardSubtotal: standard.length > 0 ? draft?.summary.standardSubtotal : null,
    acceptPolicies: form.acceptPolicies,
  }), [draft, form, delivery.areaId, delivery.date, savedAddress, standard.length])

  // One key per distinct submission: retries of the same data reuse it, edited data gets a new one.
  const payloadJson = JSON.stringify(payload)
  const idempotencyKey = useMemo(() => newCheckoutKey(), [payloadJson]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loadError) return <Alert tone="error">{loadError.message}</Alert>
  if (!draft) return <div className="flex justify-center py-24"><Spinner label="Preparing checkout" /></div>
  if (standard.length === 0 && custom.length === 0) {
    return (
      <div className="py-12 text-center">
        <h1 className="text-4xl">Your cart is empty</h1>
        <Link to="/products" className="mt-6 inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">Browse gifts</Link>
      </div>
    )
  }

  const deliveryCharge = delivery.deliveryCharge ?? null
  const standardTotal = standard.length > 0 && deliveryCharge != null
    ? (Number(draft.summary.standardSubtotal) + Number(deliveryCharge)).toFixed(2) : null

  function next() {
    if (step === 0) {
      const e = validateDetails(form, delivery, addresses.length > 0, currentKey)
      setErrors(e)
      if (Object.keys(e).length > 0) return
    }
    if (step === 1 && !form.paymentMethod) {
      setErrors({ paymentMethod: 'Choose a payment method.' })
      return
    }
    setErrors({})
    setStep(step + 1)
    window.scrollTo?.({ top: 0 })
  }

  const needsCardPayment = standard.length > 0 && form.paymentMethod === 'STRIPE'

  async function submit() {
    if (!form.acceptPolicies) {
      setErrors({ acceptPolicies: 'Please accept the delivery, payment and order policies.' })
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      const result = await placeOrder(payload, idempotencyKey)
      cart.refresh?.()
      navigate('/checkout/confirmation', { replace: true, state: { result } })
    } catch (error) {
      setSubmitError(error)
      const fieldMap = Object.fromEntries((error.fieldErrors ?? []).map((f) => [f.field, f.message]))
      setErrors(fieldMap)
      if (['CART_CHANGED', 'PRICE_CHANGED', 'CHECKOUT_NOT_READY', 'STOCK_UNAVAILABLE'].includes(error.code)) {
        loadDraft()
      }
      // Address, area or date problems are fixed on the delivery step.
      if (DELIVERY_ERROR_CODES.includes(error.code) || error.code?.startsWith('DELIVERY_DATE_')) {
        setErrors((e) => ({ ...e, [error.code.startsWith('DELIVERY_DATE_') ? 'date' : 'area']: error.message }))
        setStep(0)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const headline = ['Where’s your gift going?', 'Choose your payment method.', 'One last look.'][step]
  return (
    <div>
      <p className="text-caption font-semibold uppercase tracking-wide text-rose">Checkout / {['Delivery details', 'Payment method', 'Review order'][step]}</p>
      <h1 className="mt-2 text-4xl md:text-5xl">{headline}</h1>
      <p className="mt-2 text-small text-muted">
        {mixed ? 'You’ll receive two references. The standard order is confirmed after checks; the custom request needs owner review and your approval.'
          : custom.length > 0 ? 'For customized gifts, your selected date is a request until the owner confirms it.'
            : 'Ready-to-order gifts are confirmed as soon as stock, price and delivery checks pass.'}
      </p>
      <CheckoutSteps current={step} onSelect={setStep} />

      {submitError && (
        <Alert tone="error" className="mt-6" title="Your order was not placed">
          {submitError.message} Your details are kept; nothing was charged and your cart is unchanged.
        </Alert>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-6">
          {step === 0 && (
            <>
              <Card>
                <h2 className="text-2xl">Your information</h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <TextField label="Full name" required value={form.fullName} error={errors.fullName} onChange={(e) => set({ fullName: e.target.value })} />
                  <TextField label="Mobile number" type="tel" required hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.phone} error={errors.phone} onChange={(e) => set({ phone: e.target.value })} />
                  <TextField label="Email address" type="email" value={form.email} error={errors.email} onChange={(e) => set({ email: e.target.value })} className="md:col-span-2" />
                </div>
              </Card>
              <Card>
                <h2 className="text-2xl">Gift recipient</h2>
                <label className="mt-3 flex items-center gap-2 text-small">
                  <input type="checkbox" checked={form.sameAsCustomer} onChange={(e) => set({ sameAsCustomer: e.target.checked })} />
                  This gift is for me · use my contact details
                </label>
                {!form.sameAsCustomer && (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <TextField label="Recipient name" required value={form.recipientName} error={errors.recipientName} onChange={(e) => set({ recipientName: e.target.value })} />
                    <TextField label="Recipient phone number" type="tel" required hint="Use 07XXXXXXXX or +947XXXXXXXX." value={form.recipientPhone} error={errors.recipientPhone} onChange={(e) => set({ recipientPhone: e.target.value })} />
                  </div>
                )}
                <TextArea label="Gift message (optional)" rows={2} maxLength={250} className="mt-4" value={form.giftMessage} onChange={(e) => set({ giftMessage: e.target.value })} />
              </Card>
              <Card>
                <h2 className="text-2xl">Delivery address</h2>
                {addresses.length > 0 && (
                  <fieldset className="mt-4 rounded-card bg-cream p-4">
                    <legend className="font-display text-xl">Saved delivery address</legend>
                    {addresses.map((a) => (
                      <label key={a.id} className="mt-2 flex items-start gap-2 text-small">
                        <input type="radio" name="address" checked={form.addressId === String(a.id)} onChange={() => set({ addressId: String(a.id) })} />
                        <span>
                          {a.label ? `${a.label} · ` : ''}{addressText(a)}
                          {areas.length > 0 && !resolveDeliveryArea(areas, a.district, a.city) && <span className="text-danger"> · Delivery not available</span>}
                        </span>
                      </label>
                    ))}
                    <label className="mt-2 flex items-center gap-2 text-small">
                      <input type="radio" name="address" checked={form.addressId === 'new'} onChange={() => set({ addressId: 'new' })} />
                      Use a new address
                    </label>
                  </fieldset>
                )}
                {(!savedAddress) && (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <TextField label="Address line" required className="md:col-span-2" value={form.address.addressLine1} error={errors.addressLine1} onChange={(e) => setAddress({ addressLine1: e.target.value })} />
                    <TextField label="Address line 2 (optional)" className="md:col-span-2" value={form.address.addressLine2} onChange={(e) => setAddress({ addressLine2: e.target.value })} />
                    <SelectField label="District" required value={form.address.district} error={errors.district}
                      disabled={districts.length === 0}
                      options={[{ value: '', label: districts.length ? 'Choose district' : 'No delivery districts yet' },
                        ...districts.map((d) => ({ value: d.district, label: d.district }))]}
                      onChange={(e) => setAddress({ district: e.target.value, city: '' })} />
                    {freeTextTown ? (
                      <TextField label="City or town" required value={form.address.city} error={errors.city}
                        disabled={!form.address.district} list="checkout-delivery-towns"
                        hint={districtEntry ? `We deliver anywhere in ${districtEntry.district}.` : 'Choose the district first.'}
                        onChange={(e) => setAddress({ city: e.target.value })} />
                    ) : (
                      <SelectField label="City or town" required value={form.address.city} error={errors.city}
                        options={[{ value: '', label: 'Choose city or town' }, ...districtEntry.towns.map((t) => ({ value: t.name, label: t.name }))]}
                        onChange={(e) => setAddress({ city: e.target.value })} />
                    )}
                    {freeTextTown && districtEntry?.towns.length > 0 && (
                      <datalist id="checkout-delivery-towns">
                        {districtEntry.towns.map((t) => <option key={t.name} value={t.name} />)}
                      </datalist>
                    )}
                    <TextField label="Postal code (if applicable)" value={form.address.postalCode} onChange={(e) => setAddress({ postalCode: e.target.value })} />
                  </div>
                )}
                <TextArea label="Additional delivery instructions" rows={2} maxLength={500} className="mt-4" value={form.instructions} onChange={(e) => set({ instructions: e.target.value })} />
              </Card>
            </>
          )}

          {step === 1 && (
            <Card>
              {methods.loading && <Spinner label="Loading payment methods" />}
              {methods.error && <Alert tone="error">{methods.error.message}</Alert>}
              {methods.data && (
                <PaymentMethodSelector methods={methods.data} value={form.paymentMethod}
                  onChange={(code) => set({ paymentMethod: code })} amountPayable={standardTotal}
                  customOrder={standard.length === 0} error={errors.paymentMethod} />
              )}
              {mixed && <p className="mt-4 text-small text-muted">Your choice applies to the standard order now and is saved as your preference for the custom request, which is paid only after you accept its quotation.</p>}
            </Card>
          )}

          {step === 2 && (
            <>
              <Card>
                <h2 className="text-2xl">Customer and recipient</h2>
                <p className="mt-2 text-small text-muted">{form.fullName} · {form.phone}{form.email ? ` · ${form.email}` : ''}</p>
                <p className="text-small text-muted">Recipient: {form.sameAsCustomer ? 'You' : `${form.recipientName} · ${form.recipientPhone}`}</p>
                {form.giftMessage && <p className="text-small text-muted">Gift message: {form.giftMessage}</p>}
                <Button variant="ghost" size="sm" className="mt-2" onClick={() => setStep(0)}>Edit Contact Details</Button>
              </Card>
              <Card>
                <h2 className="text-2xl">Delivery details</h2>
                <p className="mt-2 text-small text-muted">{savedAddress ? addressText(savedAddress) : addressText(form.address)}</p>
                <p className="text-small text-muted">
                  {standard.length > 0 ? 'Standard scheduled' : ''}{mixed ? ' / ' : ''}{custom.length > 0 ? 'custom requested' : ''}: {delivery.date}
                </p>
                <Button variant="ghost" size="sm" className="mt-2" onClick={() => setStep(0)}>Edit Delivery</Button>
              </Card>
              {standard.length > 0 && (
                <Card>
                  <h2 className="text-2xl">Ready-to-order gifts</h2>
                  <ul className="mt-3 flex flex-col gap-2 text-small">
                    {standard.map((l) => (
                      <li key={l.itemId} className="flex justify-between gap-3">
                        <span>{l.productName}{l.variantLabel ? ` · ${l.variantLabel}` : ''} · Qty {l.quantity}</span>
                        <span>{formatMoney(l.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to="/cart" className="mt-3 inline-block text-small text-rose">Edit Cart</Link>
                </Card>
              )}
              {custom.length > 0 && (
                <Card>
                  <h2 className="text-2xl">Custom request</h2>
                  <ul className="mt-3 flex flex-col gap-2 text-small">
                    {custom.map((c) => (
                      <li key={c.itemId} className="flex justify-between gap-3">
                        <span>{c.title}</span><span>{c.knownSubtotal != null ? formatMoney(c.knownSubtotal) : 'Quotation required'}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex justify-between text-small"><span className="text-muted">Known custom subtotal</span><span>{formatMoney(draft.summary.customKnownSubtotal)}</span></p>
                  <p className="flex justify-between text-small"><span className="text-muted">Custom total</span><span>Quotation required</span></p>
                  <p className="mt-2 text-caption text-muted">Any mug artwork or sourcing details are subject to owner review. No stock is reserved and nothing is due until you accept the quotation.</p>
                </Card>
              )}
            </>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          {step === 0 && (
            <Card>
              <h2 className="text-xl">Delivery date</h2>
              <div className="mt-3">
                <DeliveryDatePicker variantIds={variantIds} value={delivery} onChange={setDelivery} showArea={false}
                  district={destination.district} town={destination.town}
                  dateNote={custom.length > 0 ? 'Standard gifts are scheduled for this date; for custom requests it is a requested date the owner confirms.' : undefined} />
              </div>
              {standardTotal && (
                <p className="mt-3 flex justify-between text-small">
                  <span className="text-muted">Standard order total</span>
                  <span className="font-semibold text-ink">{formatMoney(standardTotal)}</span>
                </p>
              )}
              {errors.area && <p className="mt-2 text-small text-danger">{errors.area}</p>}
              {errors.date && <p className="mt-2 text-small text-danger">{errors.date}</p>}
            </Card>
          )}
          {step === 2 && (
            <Card>
              <h2 className="text-2xl">Payment and submission</h2>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-small">
                <dt className="text-muted">Payment method</dt><dd className="text-right">{PAYMENT_METHOD_LABEL[form.paymentMethod]}</dd>
                {standard.length > 0 && <>
                  <dt className="text-muted">Products</dt><dd className="text-right">{formatMoney(draft.summary.standardSubtotal)}</dd>
                  <dt className="text-muted">Delivery</dt><dd className="text-right">{deliveryCharge != null ? formatMoney(deliveryCharge) : '-'}</dd>
                  <dt className="font-semibold">Standard order total</dt><dd className="text-right text-lg font-semibold">{standardTotal ? formatMoney(standardTotal) : '-'}</dd>
                </>}
                {custom.length > 0 && <><dt className="text-muted">Custom request</dt><dd className="text-right">Quotation required</dd></>}
              </dl>
              <label className="mt-4 flex items-start gap-2 text-small">
                <input type="checkbox" checked={form.acceptPolicies} onChange={(e) => set({ acceptPolicies: e.target.checked })} />
                <span>I acknowledge the delivery, payment and order policies. <Link to="/contact" className="text-rose">Read Policies</Link></span>
              </label>
              {errors.acceptPolicies && <p className="mt-1 text-small text-danger">{errors.acceptPolicies}</p>}
              <Button className="mt-4 w-full" loading={submitting} onClick={submit}>
                {mixed ? 'Place Order & Submit Request' : needsCardPayment ? 'Place Order & Continue' : standard.length > 0 ? 'Place Order' : 'Submit Request'}
              </Button>
              {needsCardPayment && <p className="mt-2 text-center text-small text-muted">Pay with a test card after you review your order reference.</p>}
            </Card>
          )}
          <div className="flex flex-wrap gap-3">
            {step < 2 && <Button onClick={next}>{step === 0 ? 'Continue to Payment' : 'Review Order'}</Button>}
            {step === 0
              ? <Link to="/cart" className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Back to Cart</Link>
              : <Button variant="secondary" onClick={() => setStep(step - 1)}>Back</Button>}
          </div>
        </aside>
      </div>
    </div>
  )
}
