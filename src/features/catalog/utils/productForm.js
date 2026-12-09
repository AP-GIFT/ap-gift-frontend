// Form state helpers for the owner product editor.

export const emptyVariant = () => ({ key: crypto.randomUUID(), id: null, size: '', color: '', price: '', active: true })
export const emptyField = () => ({ uid: crypto.randomUUID(), key: '', label: '', type: 'TEXT', required: false, maxLength: '', options: '', helpText: '' })

/** Builds the form state from an AdminProduct (or blank for a new product). */
export function initialForm(product, categories) {
  if (!product) {
    return {
      categoryId: categories[0]?.id ?? '', name: '', shortDescription: '', description: '', pricingMode: 'FIXED_PRICE',
      fulfilmentType: 'STOCKED', preparationDays: 3, giftBoxEligible: false, featured: false, occasions: [],
      variants: [emptyVariant()], fields: [],
    }
  }
  return {
    categoryId: product.category.id, name: product.name, shortDescription: product.shortDescription ?? '',
    description: product.description ?? '', pricingMode: product.pricingMode, fulfilmentType: product.fulfilmentType,
    preparationDays: product.preparationDays, giftBoxEligible: product.giftBoxEligible, featured: product.featured,
    occasions: product.occasions ?? [],
    variants: product.variants.map((v) => ({ key: String(v.id), id: v.id, size: v.size ?? '', color: v.color ?? '', price: v.price ?? '', active: v.active })),
    fields: product.customizationFields.map((f) => ({
      uid: f.key, key: f.key, label: f.label, type: f.type, required: f.required, maxLength: f.maxLength ?? '',
      options: (f.options ?? []).join('\n'), helpText: f.helpText ?? '',
    })),
  }
}

/** Converts the form into the ProductRequest body. Quotation products never send prices. */
export function toRequest(form, version) {
  const quote = form.pricingMode === 'QUOTATION_REQUIRED'
  return {
    categoryId: Number(form.categoryId), name: form.name.trim(), shortDescription: form.shortDescription.trim() || null,
    description: form.description.trim() || null, pricingMode: form.pricingMode, fulfilmentType: form.fulfilmentType,
    preparationDays: Number(form.preparationDays) || 0, giftBoxEligible: !quote && form.giftBoxEligible,
    featured: form.featured, occasions: form.occasions,
    variants: form.variants.map((v) => ({
      id: v.id, size: v.size.trim() || null, color: v.color.trim() || null,
      price: quote || v.price === '' ? null : String(v.price), active: v.active,
    })),
    customizationFields: form.fields.map((f) => ({
      key: f.key.trim(), label: f.label.trim(), type: f.type, required: f.required,
      maxLength: (f.type === 'TEXT' || f.type === 'LONG_TEXT') && f.maxLength ? Number(f.maxLength) : null,
      options: f.type === 'SELECT' ? f.options.split('\n').map((o) => o.trim()).filter(Boolean) : null,
      helpText: f.helpText.trim() || null,
    })),
    version,
  }
}
