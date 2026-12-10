import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, Dialog, SelectField, Spinner, TextArea, TextField } from '../../../components/ui'
import { cn } from '../../../utils/cn.js'
import { fetchCategories, fetchProduct, fetchProducts } from '../../catalog/api/catalogApi.js'
import ProductImage from '../../catalog/components/ProductImage.jsx'
import { availabilityOf, formatPrice, priceLabel } from '../../catalog/utils/catalogFormat.js'
import * as cartApi from '../api/cartApi.js'
import BuilderSteps from '../components/BuilderSteps.jsx'
import GiftBoxSummary from '../components/GiftBoxSummary.jsx'
import PrivateImage from '../components/PrivateImage.jsx'
import QuantityStepper from '../components/QuantityStepper.jsx'
import ReferenceImageUpload from '../components/ReferenceImageUpload.jsx'
import StateNotice from '../components/StateNotice.jsx'
import { useCart } from '../context/cartContext.js'
import { money } from '../utils/cartFormat.js'
import { categoryIllustration } from '../../../assets/illustrations/index.js'

const STEP_OF = { choose: 1, personalize: 2, review: 3 }
const BOX_ICONS = ['▢', '🎀', '◈', '?']

function Header({ crumb, title, text }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-caption text-muted">
        <Link to="/" className="hover:text-rose">Home</Link> / <Link to="/gift-box" className="hover:text-rose">Build a Gift Box</Link>{crumb && ` / ${crumb}`}
      </nav>
      <div className="mt-6 flex items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl">{title}</h1>
          <p className="mt-3 text-body text-muted">{text}</p>
        </div>
        <img src={categoryIllustration('gift-boxes')} alt="" className="hidden w-44 shrink-0 rounded-card md:block" />
      </div>
    </>
  )
}

/** Step 1 (C05.1, C05.2): eligible gifts with search and category chips. */
function ChooseGifts({ onAdd, busy, boxId }) {
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [products, setProducts] = useState(null)
  const [quantities, setQuantities] = useState({})
  const [picking, setPicking] = useState(null)

  useEffect(() => {
    fetchCategories().then(setCategories, () => setCategories([]))
  }, [])
  useEffect(() => {
    let active = true
    fetchProducts({ giftBoxEligible: true, category, q: query, size: 24 }).then(
      (page) => active && setProducts(page.content),
      () => active && setProducts([]),
    )
    return () => {
      active = false
    }
  }, [category, query])

  const add = async (card) => {
    const detail = await fetchProduct(card.slug)
    const sellable = detail.variants.filter((v) => v.availability !== 'OUT_OF_STOCK')
    if (detail.variants.length === 1) onAdd(detail.variants[0].id, quantities[card.id] ?? 1)
    else setPicking({ detail, variantId: sellable[0]?.id ?? detail.variants[0].id, quantity: quantities[card.id] ?? 1 })
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl">Choose a little joy</h2>
        <span className="rounded-input border border-rose bg-rose-pale px-3 py-2 text-small text-ink">☑ Eligible items only</span>
      </div>
      <form className="mt-4" role="search" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()) }}>
        <TextField label="Find something they love" type="search" value={q} maxLength={100} placeholder="Search eligible gifts" onChange={(e) => setQ(e.target.value)} />
      </form>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Categories">
        {[{ slug: '', name: 'All eligible' }, ...categories].map((c) => (
          <button key={c.slug} type="button" aria-pressed={category === c.slug} onClick={() => setCategory(c.slug)}
            className={cn('rounded-input border px-3 py-2 text-small', category === c.slug ? 'border-rose bg-rose text-white' : 'border-rose/40 bg-surface text-rose')}>
            {c.name}
          </button>
        ))}
      </div>
      <p className="mt-3 text-caption text-muted">Only gifts marked eligible by the owner appear here. Availability and combination feasibility are confirmed by the owner.</p>
      {products === null ? <div className="py-12"><Spinner label="Loading gifts" /></div> : products.length === 0 ? (
        <p className="mt-6 rounded-card bg-surface p-6 text-small text-muted">No eligible gifts match. Try another category or request a special item.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
          {products.map((p) => {
            const availability = availabilityOf(p)
            const out = p.availability === 'OUT_OF_STOCK'
            return (
              <article key={p.id} className="flex flex-col rounded-card border border-border bg-surface p-3">
                <ProductImage image={p.image} alt={p.name} className="aspect-square w-full rounded-input" />
                <p className="mt-3 text-caption font-semibold uppercase text-muted">{p.category?.name}</p>
                <h3 className="text-body font-semibold">{p.name}</h3>
                <p className="text-small text-rose">{priceLabel(p)}</p>
                <p className="mt-1 text-caption text-muted">{availability.icon} {availability.label}</p>
                <div className="mt-auto flex flex-col gap-2 pt-3">
                  <QuantityStepper className="w-full justify-between" value={quantities[p.id] ?? 1} max={12}
                    onChange={(v) => setQuantities((s) => ({ ...s, [p.id]: v }))} />
                  <Button variant="secondary" size="sm" disabled={busy || out} onClick={() => add(p)}>{out ? 'Unavailable' : 'Add to Box'}</Button>
                </div>
              </article>
            )
          })}
        </div>
      )}
      <div className="mt-8 rounded-card bg-surface p-5">
        <p className="font-display text-xl">Can’t find what you’re looking for?</p>
        <p className="mt-1 text-small text-muted">Cakes, oversized bears and other items that are not eligible can be requested as a special item. The owner checks fit and sourcing.</p>
        <Link to={`/gift-box/special-request${boxId ? `?box=${boxId}` : ''}`} className="mt-3 inline-flex h-10 items-center rounded-input border border-rose px-4 text-button text-rose">Request a Special Item</Link>
      </div>
      {picking && (
        <Dialog open title={`Choose an option for ${picking.detail.name}`} onClose={() => setPicking(null)}>
          <SelectField label="Option" value={picking.variantId} onChange={(e) => setPicking({ ...picking, variantId: Number(e.target.value) })}
            options={picking.detail.variants.map((v) => ({
              value: v.id,
              label: `${[v.size, v.color].filter(Boolean).join(' · ')} · ${formatPrice(v.price)}${v.availability === 'OUT_OF_STOCK' ? ' (out of stock)' : ''}`,
            }))} />
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setPicking(null)}>Cancel</Button>
            <Button onClick={() => { onAdd(picking.variantId, picking.quantity); setPicking(null) }}>Add to Box</Button>
          </div>
        </Dialog>
      )}
    </section>
  )
}

const EMPTY = { occasion: '', relationship: '', recipientName: '', boxStyle: '', boxColour: '', wrappingStyle: '', giftMessage: '', instructions: '' }

/** Step 2 (C05.3): occasion, recipient, packaging preferences, message and reference image. */
function Personalize({ box, options, onSave, busy }) {
  const p = box.personalization
  const [form, setForm] = useState(() => ({ ...EMPTY, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => k in EMPTY && v)) }))
  const [image, setImage] = useState(p.referenceImage)
  const [errors, setErrors] = useState({})
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const opts = (list, placeholder) => [{ value: '', label: placeholder }, ...list.map((o) => ({ value: o, label: o }))]

  const submit = (e) => {
    e.preventDefault()
    const found = {}
    if (!form.occasion) found.occasion = 'Choose the occasion.'
    if (!form.boxStyle) found.boxStyle = 'Choose how you would like it wrapped.'
    setErrors(found)
    if (Object.keys(found).length) return
    onSave({ ...form, referenceImageId: image?.id ?? null })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {Object.keys(errors).length > 0 && (
        <StateNotice tone="warning" title="A little more information, please">Complete the required fields before continuing.</StateNotice>
      )}
      <section className="rounded-card bg-surface p-5">
        <h2 className="font-display text-2xl">A thoughtful place to start</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <SelectField label="Occasion" required value={form.occasion} error={errors.occasion} onChange={set('occasion')} options={opts(options.occasions, 'Choose occasion')} />
          <SelectField label="Recipient relationship" value={form.relationship} onChange={set('relationship')} options={opts(options.relationships, 'Choose relationship')} />
          <TextField className="md:col-span-2" label="Recipient name (optional)" hint="Leave blank if you would rather not add a name." maxLength={80} value={form.recipientName} onChange={set('recipientName')} />
          <SelectField label="Preferred gift box colour" value={form.boxColour} onChange={set('boxColour')} options={opts(options.boxColours, 'Choose box colour')} />
          <SelectField label="Preferred wrapping style" value={form.wrappingStyle} onChange={set('wrappingStyle')} options={opts(options.wrappingStyles, 'Choose wrapping')} />
        </div>
        <p className="mt-2 text-caption text-muted">Preferences are configurable and subject to owner confirmation.</p>
      </section>
      <section className="rounded-card bg-surface p-5">
        <h2 className="font-display text-2xl">How would you like it wrapped? <span className="text-rose">*</span></h2>
        <p className="mt-1 text-caption text-muted">Packaging preferences. Availability and charges are confirmed by the owner.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4" role="radiogroup" aria-label="Box preference">
          {options.boxStyles.map((style, i) => (
            <button key={style} type="button" role="radio" aria-checked={form.boxStyle === style} onClick={() => setForm((f) => ({ ...f, boxStyle: style }))}
              className={cn('flex min-h-32 flex-col items-center justify-center gap-2 rounded-card border p-4 text-center', form.boxStyle === style ? 'border-rose bg-rose-pale' : 'border-border')}>
              <span aria-hidden="true" className="text-3xl text-rose">{BOX_ICONS[i % BOX_ICONS.length]}</span>
              <span className="text-small font-medium">{style}</span>
              {form.boxStyle === style && <span className="text-caption text-rose">✓ Selected</span>}
            </button>
          ))}
        </div>
        {errors.boxStyle && <p className="mt-2 text-caption text-danger">{errors.boxStyle}</p>}
      </section>
      <section className="rounded-card bg-surface p-5">
        <h2 className="font-display text-2xl">Words that make it personal</h2>
        <div className="mt-4 flex flex-col gap-4">
          <TextArea label="Personalized message (optional)" rows={3} maxLength={options.giftMessageMaxLength} value={form.giftMessage} onChange={set('giftMessage')}
            hint={`Check the spelling of names before continuing. ${form.giftMessage.length} / ${options.giftMessageMaxLength} characters`} />
          <TextArea label="Additional customization instructions (optional)" rows={3} maxLength={1000} value={form.instructions} onChange={set('instructions')} hint="Share preferences; the owner will check feasibility." />
          <ReferenceImageUpload value={image} onChange={setImage} />
        </div>
        <p className="mt-4 text-small text-rose">Packaging and special customization charges will be confirmed by the owner.</p>
      </section>
      <div className="flex flex-wrap gap-3">
        <Link to={`/gift-box?box=${box.itemId}`} className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Back to Gifts</Link>
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Continue to Review'}</Button>
      </div>
    </form>
  )
}

/** Step 3 (C05.4): what is inside, personal touches and what is still to be confirmed. */
function Review({ box, onAddToCart, busy }) {
  const p = box.personalization
  const touches = [['Occasion', p.occasion], ['Relationship', p.relationship], ['Recipient', p.recipientName], ['Box preference', p.boxStyle], ['Box colour', p.boxColour], ['Wrapping', p.wrappingStyle]]
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card bg-surface p-5">
        <h2 className="font-display text-2xl">The gifts inside</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {box.items.map((i) => (
            <li key={i.itemId} className="flex items-center gap-3 rounded-input border border-border p-3">
              <ProductImage image={i.imageUrl ? { url: i.imageUrl } : null} alt={i.productName} className="h-12 w-12 rounded-input" />
              <div className="flex-1"><p className="text-small">{i.productName}</p><p className="text-caption text-muted">{i.variantLabel} · {money(i.unitPrice)}</p></div>
              <span className="text-small">× {i.quantity}</span>
            </li>
          ))}
          {box.specialItems.map((s) => (
            <li key={s.itemId} className="flex items-center justify-between rounded-input border border-border p-3">
              <div><p className="text-small">{s.itemName}</p><p className="text-caption text-rose">Quote Required</p></div>
              <span className="text-small">× {s.quantity}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-card bg-surface p-5">
        <h2 className="font-display text-2xl">The personal touches</h2>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {touches.map(([label, value]) => (
            <div key={label}><dt className="text-caption text-muted">{label}</dt><dd className="text-small">{value || 'Not provided'}</dd></div>
          ))}
        </dl>
        <div className="mt-4 rounded-input bg-cream p-4">
          <p className="text-label">Your gift message</p>
          <p className="mt-1 text-small">{p.giftMessage || 'No message'}</p>
          {p.instructions && <p className="mt-2 text-small text-muted">Additional instructions: {p.instructions}</p>}
          <p className="mt-2 text-small text-muted">Personalization reference image: {p.referenceImage ? p.referenceImage.fileName : 'Not provided'}</p>
          {p.referenceImage && <PrivateImage url={p.referenceImage.url} alt="Reference" className="mt-2 h-24 w-24 rounded-input" />}
        </div>
      </section>
      <section className="rounded-card bg-surface p-5">
        <h2 className="font-display text-2xl">Still to be confirmed</h2>
        <dl className="mt-3 divide-y divide-border text-small">
          <div className="flex justify-between py-2"><dt className="text-muted">Known item subtotal</dt><dd>{money(box.knownSubtotal)}</dd></div>
          {box.specialItems.length > 0 && <div className="flex justify-between py-2"><dt className="text-muted">Pending item prices</dt><dd className="text-rose">Quote Required</dd></div>}
          <div className="flex justify-between py-2"><dt className="text-muted">Packaging cost</dt><dd>Awaiting confirmation</dd></div>
          <div className="flex justify-between py-2"><dt className="text-muted">Customization cost</dt><dd>Awaiting confirmation</dd></div>
          <div className="flex justify-between py-2"><dt className="text-muted">Delivery cost</dt><dd>Awaiting confirmation</dd></div>
        </dl>
      </section>
      <section className="rounded-card bg-rose-pale p-5">
        <p className="font-display text-xl">Made for them. Reviewed with care.</p>
        <p className="mt-2 text-small">Your gift box is a customized order. The owner checks product availability, combination, packaging and delivery, then sends a quotation for you to accept.</p>
      </section>
      {box.issues.filter((i) => i.blocking).map((i) => <Alert key={i.code} tone="error">{i.message}</Alert>)}
      <div className="flex flex-wrap gap-3">
        <Link to={`/gift-box/personalize?box=${box.itemId}`} className="inline-flex h-11 items-center rounded-input border border-rose px-5 text-button text-rose">Back to Personalize</Link>
        {box.state === 'DRAFT' ? (
          <Button onClick={onAddToCart} disabled={busy || !box.readyForCart}>{busy ? 'Adding…' : 'Add Gift Box to Cart'}</Button>
        ) : (
          <Link to="/cart" className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white">Back to Cart</Link>
        )}
      </div>
      <p className="text-caption text-muted">No final total is shown while any item price or charge is unknown.</p>
    </div>
  )
}

/** C05.1 to C05.4 gift box builder. Guests can build without logging in. */
export default function GiftBoxBuilderPage({ step = 'choose' }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const cart = useCart()
  const boxParam = params.get('box')
  const [box, setBox] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [options, setOptions] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState(null)
  const [notice, setNotice] = useState(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    const load = boxParam ? cartApi.getGiftBox(boxParam) : cartApi.getCurrentGiftBox()
    Promise.all([load, cartApi.getGiftBoxOptions()]).then(
      ([b, o]) => {
        if (!active) return
        setBox(b)
        setOptions(o)
        setLoaded(true)
      },
      (e) => {
        if (!active) return
        setFailure(e)
        setLoaded(true)
      },
    )
    return () => {
      active = false
    }
  }, [boxParam])

  const run = useCallback(async (call, message) => {
    setBusy(true)
    setFailure(null)
    setNotice(null)
    try {
      const result = await call()
      if (result?.itemId) setBox(result)
      if (message) setNotice(message)
      return result
    } catch (e) {
      setFailure(e)
      return null
    } finally {
      setBusy(false)
    }
  }, [])

  const ensureBox = async () => box ?? (await cartApi.startGiftBox())
  const boxQuery = box ? `?box=${box.itemId}` : ''

  if (cart.disabled) return <Alert tone="info">The owner account cannot build gift boxes.</Alert>
  if (!loaded) return <div className="flex justify-center py-24"><Spinner label="Loading your gift box" /></div>

  const current = STEP_OF[step]
  const titles = {
    choose: ['', 'Their favourites. Your personal touch.', 'Create a thoughtful gift box by combining the things they love.'],
    personalize: ['Personalize', 'Make it unmistakably theirs.', 'Tell us about the person, the occasion and the details that make it special.'],
    review: ['Review', 'A little box. A lot of thought.', 'Check the gifts and the little details before adding your box to the cart.'],
  }[step]

  if (done) {
    return (
      <div>
        <Header crumb="Review" title="Your gift box is in the cart." text="Thank you for building something special." />
        <BuilderSteps current={4} />
        <StateNotice tone="success" title="Custom gift box added to cart" className="mt-8"
          action={<div className="flex gap-4"><Link className="text-button text-rose underline" to="/cart">View Cart</Link><Link className="text-button text-muted" to="/gift-box">Build another box</Link></div>}>
          This is a custom request, not a confirmed order. The owner will confirm the price and delivery; you must accept any revised quotation.
        </StateNotice>
      </div>
    )
  }

  if (step !== 'choose' && (!box || box.items.length === 0)) {
    return (
      <div>
        <Header crumb={titles[0]} title={titles[1]} text={titles[2]} />
        <StateNotice tone="info" title="Every thoughtful gift starts somewhere." className="mt-8" action={<Link className="text-button text-rose underline" to="/gift-box">Choose your gifts</Link>}>
          Add your first item to get started.
        </StateNotice>
      </div>
    )
  }

  const summary = (
    <GiftBoxSummary
      box={box}
      busy={busy}
      onQuantity={step === 'review' ? null : (line, q) => run(() => cartApi.updateGiftBoxItem(box.itemId, line.itemId, q), 'Quantity updated. Known item costs are recalculated. Quoted charges remain pending.')}
      onRemove={step === 'review' ? null : (line) => run(() => cartApi.removeGiftBoxItem(box.itemId, line.itemId), 'Item removed. Your known subtotal has been updated.')}
      onContinue={step === 'choose' ? () => navigate(`/gift-box/personalize${boxQuery}`) : null}
      onClear={step === 'choose' && box ? () => run(async () => {
        await cartApi.deleteGiftBox(box.itemId)
        setBox(null)
        await cart.refresh()
        navigate('/gift-box', { replace: true })
      }, 'Your gift box was cleared.') : null}
    />
  )

  return (
    <div>
      <Header crumb={titles[0]} title={titles[1]} text={titles[2]} />
      <BuilderSteps current={current} />
      {box?.state === 'ACTIVE' && <p className="mt-4 text-small text-muted">ⓘ You are editing a gift box that is already in your cart. Changes are saved straight away.</p>}
      {failure && <StateNotice tone="warning" className="mt-6" title={failure.code === 'NOT_GIFT_BOX_ELIGIBLE' ? 'This item needs a fit review' : failure.code === 'GIFT_BOX_FULL' || failure.code === 'QUANTITY_LIMIT' ? 'Maximum configured quantity reached' : failure.code === 'OUT_OF_STOCK' || failure.code === 'INSUFFICIENT_STOCK' ? 'A selected item is unavailable' : 'Something needs attention'}>{failure.message}</StateNotice>}
      {notice && <StateNotice tone="success" className="mt-6" title={notice.split('.')[0]}>{notice.split('.').slice(1).join('.').trim()}</StateNotice>}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div>
          {step === 'choose' && (
            <ChooseGifts busy={busy} boxId={box?.itemId}
              onAdd={(variantId, quantity) => run(async () => {
                const target = await ensureBox()
                const updated = await cartApi.addGiftBoxItem(target.itemId, { variantId, quantity })
                return updated
              }, 'Gift added to your box. Keep choosing their favourites.')} />
          )}
          {step === 'personalize' && options && (
            <Personalize box={box} options={options} busy={busy}
              onSave={async (body) => {
                const saved = await run(() => cartApi.personalizeGiftBox(box.itemId, body))
                if (saved) navigate(`/gift-box/review?box=${box.itemId}`)
              }} />
          )}
          {step === 'review' && (
            <Review box={box} busy={busy}
              onAddToCart={async () => {
                const result = await run(() => cartApi.addGiftBoxToCart(box.itemId))
                if (result) {
                  cart.setCart(result)
                  setDone(true)
                }
              }} />
          )}
        </div>
        {summary}
      </div>
      <div className="mt-10 grid gap-4 rounded-card bg-rose-pale p-5 text-small md:grid-cols-2">
        <p>Browse and build without logging in. Register or login only before submitting your order through checkout.</p>
        <p>Minimum 3 working days. Sundays and public holidays are unavailable for delivery. Revised owner quotations require your acceptance.</p>
      </div>
    </div>
  )
}
