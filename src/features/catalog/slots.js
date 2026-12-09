/**
 * Integration slots on the product details page (C04) for Module 3 (cart, gift box and
 * personalization). Module 3 registers its components once at start-up, for example in
 * its feature index:
 *
 *   registerProductDetailSlot('purchase', AddToCartPanel)
 *   registerProductDetailSlot('customization', PersonalizationForm)
 *
 * Each component receives { product, variant, quantity, onQuantityChange }.
 * product is the public ProductDetail from GET /api/v1/products/{slug}; variant is the
 * selected VariantView (null until the customer chooses every option).
 * Until a component is registered the page shows an honest "coming soon" state.
 */
const slots = { purchase: null, customization: null }

export function registerProductDetailSlot(name, Component) {
  if (!(name in slots)) throw new Error(`Unknown product detail slot: ${name}`)
  slots[name] = Component
}

export function productDetailSlot(name) {
  return slots[name]
}
