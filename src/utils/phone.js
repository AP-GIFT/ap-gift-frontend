/** Formats a stored +94XXXXXXXXX number for display: +94 77 123 4567. */
export function formatPhone(value) {
  if (!value) return ''
  const m = /^\+94(\d{2})(\d{3})(\d{4})$/.exec(value)
  return m ? `+94 ${m[1]} ${m[2]} ${m[3]}` : value
}

/** Accepts Sri Lankan mobile numbers in local 07… or international +947… format. */
export function isSriLankanPhone(value) {
  const phone = (value ?? '').trim().replace(/[\s\-().]/g, '')
  return /^(?:07\d{8}|\+947\d{8})$/.test(phone)
}

/** Basic email format and length validation for frontend forms. */
export function isValidEmail(value) {
  const email = (value ?? '').trim()
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/** Backend password rule: 8 to 72 characters with at least one letter and one digit. */
export function passwordProblem(value) {
  if (!value || value.length < 8) return 'Use at least 8 characters.'
  if (new TextEncoder().encode(value).length > 72) return 'Use at most 72 characters.'
  if (!/\p{L}/u.test(value) || !/\d/.test(value)) return 'Include at least one letter and one digit.'
  return null
}

/** Normalizes to +94XXXXXXXXX like the backend, or returns null. */
export function normalizePhone(value) {
  if (!value) return null
  let digits = value.trim().replace(/[\s\-().]/g, '')
  if (digits.startsWith('+94')) digits = digits.slice(3)
  else if (digits.startsWith('0094')) digits = digits.slice(4)
  else if (digits.startsWith('94') && digits.length === 11) digits = digits.slice(2)
  else if (digits.startsWith('0') && digits.length === 10) digits = digits.slice(1)
  return /^[1-9]\d{8}$/.test(digits) ? `+94${digits}` : null
}
