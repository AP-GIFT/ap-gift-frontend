import { API_BASE_URL } from '../../../constants/config.js'
import { formatMoney } from '../../../utils/format.js'

/** Turns an API file path such as /api/v1/files/{id} into a full URL for <img src>. */
export function imageSrc(path) {
  if (!path) return null
  const origin = new URL(API_BASE_URL, window.location.origin).origin
  return `${origin}${path}`
}

/** Shop-style price without decimals for whole amounts, e.g. "LKR 4,400". */
export function formatPrice(amount) {
  if (amount === null || amount === undefined || amount === '') return ''
  const value = Number(amount)
  if (Number.isNaN(value)) return ''
  if (Number.isInteger(value)) return `LKR ${value.toLocaleString('en-LK')}`
  return formatMoney(amount)
}

/**
 * Price text for a product. Quotation-required products never show a price; null prices are
 * never shown as zero.
 */
export function priceLabel(product) {
  if (product.pricingMode === 'QUOTATION_REQUIRED') return 'Quote Required'
  const { priceFrom, priceTo } = product
  if (!priceFrom) return 'Price on request'
  if (priceTo && Number(priceTo) !== Number(priceFrom)) return `From ${formatPrice(priceFrom)}`
  return formatPrice(priceFrom)
}

/** Customer-facing availability (stock states come from Module 6 when connected). */
export const AVAILABILITY = {
  IN_STOCK: { label: 'In stock', tone: 'success', icon: '✓' },
  LOW_STOCK: { label: 'Only a few left', tone: 'warning', icon: '!' },
  OUT_OF_STOCK: { label: 'Out of stock', tone: 'danger', icon: '×' },
  NOT_TRACKED: { label: 'Available to order', tone: 'success', icon: '✓' },
  MADE_TO_ORDER: { label: 'Made to order', tone: 'accent', icon: '✎' },
  UNKNOWN: { label: 'Availability confirmed by the shop', tone: 'neutral', icon: 'ⓘ' },
}

export function availabilityOf(product) {
  if (product.pricingMode === 'QUOTATION_REQUIRED') {
    return { label: 'Custom order · owner review', tone: 'accent', icon: '✎' }
  }
  return AVAILABILITY[product.availability] ?? AVAILABILITY.UNKNOWN
}

export const OCCASIONS = [
  { value: 'BIRTHDAY', label: 'Birthday' },
  { value: 'VALENTINES', label: "Valentine's Day" },
  { value: 'ANNIVERSARY', label: 'Anniversary' },
  { value: 'GRADUATION', label: 'Graduation' },
  { value: 'WEDDING', label: 'Wedding' },
  { value: 'CHRISTMAS', label: 'Christmas' },
  { value: 'NEW_YEAR', label: 'New Year' },
  { value: 'MOTHERS_DAY', label: "Mother's Day" },
  { value: 'FATHERS_DAY', label: "Father's Day" },
  { value: 'OTHER', label: 'Other occasions' },
]

export const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name' },
]

export const PRODUCT_STATUS = {
  ACTIVE: { label: 'Active', tone: 'success' },
  INACTIVE: { label: 'Inactive', tone: 'neutral' },
  ARCHIVED: { label: 'Archived', tone: 'warning' },
}

export const FIELD_TYPES = [
  { value: 'TEXT', label: 'Short text' },
  { value: 'LONG_TEXT', label: 'Long text' },
  { value: 'IMAGE_UPLOAD', label: 'Photo upload' },
  { value: 'SELECT', label: 'Choice list' },
  { value: 'DATE', label: 'Date' },
  { value: 'NUMBER', label: 'Number' },
]

/** "1 working day" / "3 working days" */
export function preparationText(days) {
  if (!days) return 'Ready after order confirmation'
  return `${days} working day${days === 1 ? '' : 's'} to prepare`
}
