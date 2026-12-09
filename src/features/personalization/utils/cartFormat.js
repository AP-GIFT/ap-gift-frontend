import { formatPrice } from '../../catalog/utils/catalogFormat.js'

/** Money text; unknown amounts are never shown as zero. */
export function money(amount, unknown = 'Quotation required') {
  if (amount === null || amount === undefined || amount === '') return unknown
  return formatPrice(amount)
}

export const CUSTOM_TYPE_LABEL = {
  CUSTOMIZED_PRODUCT: 'Custom order',
  QUOTATION_PRODUCT: 'Quote Required',
  GIFT_BOX: 'Custom order',
  SPECIAL_REQUEST: 'Awaiting Owner Review',
}

export const DESIGN_STATUS = {
  AWAITING_DESIGN: { label: 'Design in preparation', tone: 'neutral' },
  AWAITING_CUSTOMER: { label: 'Design ready for review', tone: 'info' },
  CHANGES_REQUESTED: { label: 'Changes requested', tone: 'warning' },
  APPROVED: { label: 'Design approved', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
}

export const VERSION_STATUS = {
  AWAITING_CUSTOMER: 'Waiting for review',
  CHANGES_REQUESTED: 'Changes requested',
  APPROVED: 'Approved',
  SUPERSEDED: 'Superseded',
}

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Client-side check before upload; the server checks the real file type again. */
export function imageProblem(file) {
  if (!file) return 'Choose an image.'
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG or WebP image.'
  if (file.size > MAX_IMAGE_BYTES) return 'The image is larger than 5 MB.'
  return null
}

export function formatDateTime(value) {
  if (!value) return ''
  return new Date(value).toLocaleString('en-LK', { dateStyle: 'medium', timeStyle: 'short' })
}

/**
 * Guidance for the reusable customization inputs. The fields themselves come from the product
 * (owner-defined in the catalog); these presets add product-type help text and examples.
 */
export const CUSTOMIZATION_PRESETS = [
  {
    match: /mug/i,
    title: 'Mug personalization',
    guidance: 'Share the name, message and style. The owner prepares a design for your approval before printing.',
    example: 'Pink floral birthday design with the name Amaya',
  },
  {
    match: /bouquet|flower/i,
    title: 'Bouquet preferences',
    guidance: 'Tell us the colours, flowers and card message you would like. Seasonal flowers are confirmed by the owner.',
    example: 'Soft pink roses with a short card message',
  },
  {
    match: /frame|photo/i,
    title: 'Photo frame details',
    guidance: 'Upload a clear photo (JPG or PNG, up to 5 MB) and add the text to print. Low-resolution photos may be checked with you.',
    example: 'Our first trip, 2025',
  },
  {
    match: /cake/i,
    title: 'Cake details',
    guidance: 'Share flavour, message on the cake and delivery area. Customized cakes are delivered to approved nearby areas only.',
    example: 'Chocolate cake, "Happy Birthday Amaya"',
  },
]

export function presetFor(product) {
  const text = `${product?.category?.slug ?? ''} ${product?.category?.name ?? ''} ${product?.name ?? ''}`
  return CUSTOMIZATION_PRESETS.find((p) => p.match.test(text)) ?? null
}
