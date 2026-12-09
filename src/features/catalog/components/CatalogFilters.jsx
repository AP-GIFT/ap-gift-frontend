import { useState } from 'react'
import { cn } from '../../../utils/cn.js'
import { OCCASIONS } from '../utils/catalogFormat.js'

function Group({ title, children, hint }) {
  return (
    <fieldset className="mt-6">
      <legend className="text-label text-ink">{title}</legend>
      <div className="mt-3 flex flex-col gap-2">{children}</div>
      {hint && <p className="mt-2 text-caption text-muted">{hint}</p>}
    </fieldset>
  )
}

function Check({ label, checked, onChange, type = 'checkbox', name }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-input border px-3 py-2 text-small',
        checked ? 'border-rose bg-rose-pale text-rose' : 'border-border bg-surface text-ink',
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="accent-rose" />
      {label}
    </label>
  )
}

/**
 * C02/C03 filter panel. Values live in the URL (see CatalogPage); options for sizes, colours and the
 * price range come from GET /products/facets, so only filters that match real products are offered.
 */
export default function CatalogFilters({ filters, categories, facets, onChange, onClear }) {
  const [min, setMin] = useState(filters.minPrice ?? '')
  const [max, setMax] = useState(filters.maxPrice ?? '')
  const active = Object.values(filters).some((v) => (Array.isArray(v) ? v.length : v))
  const toggle = (key, value) => {
    const list = filters[key] ?? []
    onChange({ [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] })
  }
  const applyPrice = (event) => {
    event.preventDefault()
    onChange({ minPrice: min, maxPrice: max })
  }

  return (
    <div>
      <p className="font-display text-xl">Refine your search</p>
      <p className="mt-2 text-caption text-muted">{active ? 'Filters applied' : 'No filters selected'}</p>
      {active && (
        <button type="button" onClick={onClear} className="mt-3 text-small text-rose hover:underline">
          Clear All
        </button>
      )}

      <Group title="Category">
        <Check type="radio" name="category" label="All gifts" checked={!filters.category} onChange={() => onChange({ category: '', sizes: [] })} />
        {categories.map((c) => (
          <Check key={c.id} type="radio" name="category" label={c.name} checked={filters.category === c.slug}
            onChange={() => onChange({ category: c.slug, sizes: [] })} />
        ))}
      </Group>

      <form onSubmit={applyPrice}>
        <Group title="Price range (LKR)"
          hint={facets?.minPrice ? `Listed prices from LKR ${Number(facets.minPrice).toLocaleString('en-LK')} to ${Number(facets.maxPrice).toLocaleString('en-LK')}` : null}>
          <div className="flex gap-2">
            <input aria-label="Minimum price" inputMode="decimal" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ''))}
              className="h-10 w-full rounded-input border border-border bg-cream px-3 text-small" />
            <input aria-label="Maximum price" inputMode="decimal" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ''))}
              className="h-10 w-full rounded-input border border-border bg-cream px-3 text-small" />
          </div>
          <button type="submit" className="h-9 rounded-input border border-rose text-small text-rose hover:bg-rose-pale">Apply price</button>
        </Group>
      </form>

      <Group title="Product type">
        <Check label="Standard products" checked={filters.personalisable === 'false'}
          onChange={() => onChange({ personalisable: filters.personalisable === 'false' ? '' : 'false' })} />
        <Check label="Customizable products" checked={filters.personalisable === 'true'}
          onChange={() => onChange({ personalisable: filters.personalisable === 'true' ? '' : 'true' })} />
        <Check label="Quote required" checked={filters.pricingMode === 'QUOTATION_REQUIRED'}
          onChange={() => onChange({ pricingMode: filters.pricingMode ? '' : 'QUOTATION_REQUIRED' })} />
        <Check label="Gift box items" checked={filters.giftBoxEligible === 'true'}
          onChange={() => onChange({ giftBoxEligible: filters.giftBoxEligible ? '' : 'true' })} />
      </Group>

      {facets?.colors?.length > 0 && (
        <Group title="Colour">
          {facets.colors.map((color) => (
            <Check key={color} label={color} checked={(filters.colors ?? []).includes(color)} onChange={() => toggle('colors', color)} />
          ))}
        </Group>
      )}

      {filters.category && facets?.sizes?.length > 0 && (
        <Group title="Size">
          {facets.sizes.map((size) => (
            <Check key={size} label={size} checked={(filters.sizes ?? []).includes(size)} onChange={() => toggle('sizes', size)} />
          ))}
        </Group>
      )}
      {!filters.category && <p className="mt-4 text-caption text-muted">Size filters appear when you choose a category.</p>}

      <Group title="Occasion">
        {OCCASIONS.map((o) => (
          <Check key={o.value} type="radio" name="occasion" label={o.label} checked={filters.occasion === o.value}
            onChange={() => onChange({ occasion: filters.occasion === o.value ? '' : o.value })} />
        ))}
        {filters.occasion && (
          <button type="button" onClick={() => onChange({ occasion: '' })} className="text-left text-caption text-rose">
            Any occasion
          </button>
        )}
      </Group>
    </div>
  )
}
