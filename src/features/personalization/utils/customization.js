/** Client-side check matching the server rules; returns { key: message }. */
export function validateCustomization(product, values, files) {
  const errors = {}
  for (const field of product.customizationFields ?? []) {
    const value = field.type === 'IMAGE_UPLOAD' ? files[field.key]?.id : (values[field.key] ?? '').trim()
    if (field.required && !value) errors[field.key] = `${field.label} is required.`
    else if (value && field.maxLength && field.type !== 'IMAGE_UPLOAD' && value.length > field.maxLength) {
      errors[field.key] = `Use at most ${field.maxLength} characters.`
    }
  }
  return errors
}

/** Request body map: text values plus uploaded image ids; blanks are left out. */
export function customizationPayload(product, values, files) {
  const out = {}
  for (const field of product.customizationFields ?? []) {
    const value = field.type === 'IMAGE_UPLOAD' ? files[field.key]?.id : (values[field.key] ?? '').trim()
    if (value) out[field.key] = value
  }
  return out
}
