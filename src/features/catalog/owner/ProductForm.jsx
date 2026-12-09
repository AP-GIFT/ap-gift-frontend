import { useState } from 'react'
import { Alert, Button, SelectField, TextArea, TextField } from '../../../components/ui'
import { FIELD_TYPES, OCCASIONS } from '../utils/catalogFormat.js'
import { emptyField, emptyVariant } from '../utils/productForm.js'

function Section({ title, hint, children }) {
  return (
    <section className="rounded-card border border-border bg-surface p-6">
      <h2 className="text-2xl">{title}</h2>
      {hint && <p className="mt-1 text-small text-muted">{hint}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

/** Add/edit product form (A06): details, pricing type, options with prices, personalisation fields. */
export default function ProductForm({ form, setForm, categories, fieldErrors, onSubmit, saving, submitLabel }) {
  const [openField, setOpenField] = useState(null)
  const set = (changes) => setForm((f) => ({ ...f, ...changes }))
  const setVariant = (key, changes) => set({ variants: form.variants.map((v) => (v.key === key ? { ...v, ...changes } : v)) })
  const setField = (uid, changes) => set({ fields: form.fields.map((f) => (f.uid === uid ? { ...f, ...changes } : f)) })
  const quote = form.pricingMode === 'QUOTATION_REQUIRED'
  const err = (name) => fieldErrors?.[name]

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <Section title="Product details">
        <div className="grid gap-4 md:grid-cols-2">
          <TextField label="Product name" required maxLength={120} value={form.name} onChange={(e) => set({ name: e.target.value })} error={err('name')} />
          <SelectField label="Category" required value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })} error={err('categoryId')}
            options={categories.map((c) => ({ value: c.id, label: c.active ? c.name : `${c.name} (inactive)` }))} />
          <TextField className="md:col-span-2" label="Short description" maxLength={300} hint="Shown on product cards and at the top of the product page."
            value={form.shortDescription} onChange={(e) => set({ shortDescription: e.target.value })} error={err('shortDescription')} />
          <TextArea className="md:col-span-2" label="Full description" rows={5} maxLength={4000} value={form.description}
            onChange={(e) => set({ description: e.target.value })} error={err('description')} />
        </div>
      </Section>

      <Section title="Pricing and preparation" hint="Selling prices only. Stock and purchase costs are managed in Inventory.">
        <div className="grid gap-4 md:grid-cols-3">
          <SelectField label="Pricing" value={form.pricingMode} onChange={(e) => set({ pricingMode: e.target.value, giftBoxEligible: e.target.value === 'QUOTATION_REQUIRED' ? false : form.giftBoxEligible })}
            options={[{ value: 'FIXED_PRICE', label: 'Fixed price' }, { value: 'QUOTATION_REQUIRED', label: 'Quotation required' }]} />
          <SelectField label="Supply" value={form.fulfilmentType} onChange={(e) => set({ fulfilmentType: e.target.value })}
            options={[{ value: 'STOCKED', label: 'Kept in stock' }, { value: 'MADE_TO_ORDER', label: 'Made to order' }]} />
          <TextField label="Preparation time (working days)" type="number" min={0} max={60} required value={form.preparationDays}
            onChange={(e) => set({ preparationDays: e.target.value })} error={err('preparationDays')} />
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-small">
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-rose" disabled={quote} checked={form.giftBoxEligible} onChange={(e) => set({ giftBoxEligible: e.target.checked })} />
            Can be added to gift boxes {quote && <span className="text-muted">(fixed-price products only)</span>}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="accent-rose" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} />
            Feature on the homepage
          </label>
        </div>
        <fieldset className="mt-5">
          <legend className="text-label">Occasions</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {OCCASIONS.map((o) => {
              const on = form.occasions.includes(o.value)
              return (
                <button key={o.value} type="button" aria-pressed={on}
                  onClick={() => set({ occasions: on ? form.occasions.filter((x) => x !== o.value) : [...form.occasions, o.value] })}
                  className={`rounded-full border px-3 py-1 text-caption ${on ? 'border-rose bg-rose-pale text-rose' : 'border-border text-ink'}`}>
                  {o.label}
                </button>
              )
            })}
          </div>
        </fieldset>
      </Section>

      <Section title="Options and prices" hint={quote ? 'Quotation products have no fixed price; the owner quotes each request.' : 'Each size and colour combination can have its own selling price.'}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-small">
            <thead>
              <tr className="text-muted">
                <th className="py-2 pr-3 font-medium">Size</th>
                <th className="py-2 pr-3 font-medium">Colour</th>
                <th className="py-2 pr-3 font-medium">Selling price (LKR)</th>
                <th className="py-2 pr-3 font-medium">Active</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {form.variants.map((v, i) => (
                <tr key={v.key} className={v.active ? '' : 'opacity-60'}>
                  <td className="py-1 pr-3"><input aria-label={`Option ${i + 1} size`} maxLength={40} placeholder="e.g. 3.5 Feet" value={v.size} onChange={(e) => setVariant(v.key, { size: e.target.value })} className="h-10 w-full rounded-input border border-border px-3" /></td>
                  <td className="py-1 pr-3"><input aria-label={`Option ${i + 1} colour`} maxLength={40} placeholder="e.g. Cream" value={v.color} onChange={(e) => setVariant(v.key, { color: e.target.value })} className="h-10 w-full rounded-input border border-border px-3" /></td>
                  <td className="py-1 pr-3">
                    <input aria-label={`Option ${i + 1} price`} inputMode="decimal" disabled={quote} placeholder={quote ? 'Quote' : '0.00'} value={quote ? '' : v.price}
                      onChange={(e) => setVariant(v.key, { price: e.target.value.replace(/[^\d.]/g, '') })} required={!quote && v.active}
                      className="h-10 w-full rounded-input border border-border px-3 disabled:bg-cream" />
                  </td>
                  <td className="py-1 pr-3"><input type="checkbox" aria-label={`Option ${i + 1} active`} className="accent-rose" checked={v.active} onChange={(e) => setVariant(v.key, { active: e.target.checked })} /></td>
                  <td className="py-1 text-right">
                    {!v.id && form.variants.length > 1 && (
                      <button type="button" className="text-caption text-danger" onClick={() => set({ variants: form.variants.filter((x) => x.key !== v.key) })}>Remove</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button variant="secondary" size="sm" className="mt-3" onClick={() => set({ variants: [...form.variants, emptyVariant()] })} disabled={form.variants.length >= 50}>
          Add option
        </Button>
        <p className="mt-2 text-caption text-muted">Saved options are never deleted; untick Active to hide one, so past orders keep their details.</p>
      </Section>

      <Section title="Personalisation" hint="What customers can add, such as a name, a message or a photo. The cart module collects the answers.">
        {form.fields.length === 0 && <p className="text-small text-muted">This product has no personalisation fields.</p>}
        <ul className="flex flex-col gap-3">
          {form.fields.map((f) => (
            <li key={f.uid} className="rounded-input border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" className="text-left text-small font-medium" onClick={() => setOpenField(openField === f.uid ? null : f.uid)} aria-expanded={openField === f.uid}>
                  {f.label || 'New field'} <span className="text-muted">· {FIELD_TYPES.find((t) => t.value === f.type)?.label}{f.required ? ' · required' : ''}</span>
                </button>
                <button type="button" className="text-caption text-danger" onClick={() => set({ fields: form.fields.filter((x) => x.uid !== f.uid) })}>Remove</button>
              </div>
              {(openField === f.uid || !f.label) && (
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <TextField label="Label shown to customers" required maxLength={80} value={f.label}
                    onChange={(e) => setField(f.uid, { label: e.target.value, key: f.key || e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/^(\d)/, 'f_$1').slice(0, 40) })} />
                  <TextField label="Field key" required maxLength={40} pattern="[a-z][a-z0-9_]*" hint="Lowercase letters, digits and underscores" value={f.key}
                    onChange={(e) => setField(f.uid, { key: e.target.value })} />
                  <SelectField label="Type" value={f.type} onChange={(e) => setField(f.uid, { type: e.target.value })} options={FIELD_TYPES} />
                  {(f.type === 'TEXT' || f.type === 'LONG_TEXT') && (
                    <TextField label="Maximum length" type="number" min={1} max={2000} value={f.maxLength} onChange={(e) => setField(f.uid, { maxLength: e.target.value })} />
                  )}
                  {f.type === 'SELECT' && (
                    <TextArea className="md:col-span-2" label="Choices (one per line)" rows={3} value={f.options} onChange={(e) => setField(f.uid, { options: e.target.value })} />
                  )}
                  <TextField className="md:col-span-2" label="Help text" maxLength={200} value={f.helpText} onChange={(e) => setField(f.uid, { helpText: e.target.value })} />
                  <label className="flex items-center gap-2 text-small">
                    <input type="checkbox" className="accent-rose" checked={f.required} onChange={(e) => setField(f.uid, { required: e.target.checked })} />
                    Required
                  </label>
                </div>
              )}
            </li>
          ))}
        </ul>
        <Button variant="secondary" size="sm" className="mt-3" disabled={form.fields.length >= 20}
          onClick={() => {
            const field = emptyField()
            set({ fields: [...form.fields, field] })
            setOpenField(field.uid)
          }}>
          Add personalisation field
        </Button>
      </Section>

      {fieldErrors && Object.keys(fieldErrors).length > 0 && (
        <Alert tone="error" title="Please check these fields">
          <ul>{Object.entries(fieldErrors).map(([k, v]) => <li key={k}>{k}: {v}</li>)}</ul>
        </Alert>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>{submitLabel}</Button>
      </div>
    </form>
  )
}
