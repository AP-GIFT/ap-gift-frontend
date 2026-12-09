/** Exact cents arithmetic for form previews; the backend recalculates and stores the authoritative totals. */
export function toCents(value) {
  if (value === '' || value === null || value === undefined) return null
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value).trim())
  if (!match) return null
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

export function fromCents(cents) {
  if (cents === null || cents === undefined) return null
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}
