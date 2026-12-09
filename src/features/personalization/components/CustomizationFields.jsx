import { SelectField, TextArea, TextField } from '../../../components/ui'
import { presetFor } from '../utils/cartFormat.js'
import ReferenceImageUpload from './ReferenceImageUpload.jsx'

/**
 * Reusable personalization inputs (mugs, bouquets, frames, cakes and any product with owner-defined
 * fields). values maps field key -> string; image fields keep { id, fileName, url } in files.
 */
export default function CustomizationFields({ product, values, files, errors = {}, onChange, onFileChange }) {
  const fields = product.customizationFields ?? []
  if (fields.length === 0) return null
  const preset = presetFor(product)
  return (
    <fieldset className="mt-6 rounded-card border border-border bg-surface p-5">
      <legend className="px-1 font-display text-xl">{preset?.title ?? 'Personalize this gift'}</legend>
      {preset && <p className="text-small text-muted">{preset.guidance}</p>}
      <div className="mt-4 flex flex-col gap-4">
        {fields.map((field) => {
          const common = {
            label: field.label,
            required: field.required,
            error: errors[field.key],
            hint: field.helpText,
          }
          const value = values[field.key] ?? ''
          switch (field.type) {
            case 'LONG_TEXT':
              return (
                <TextArea key={field.key} {...common} rows={3} maxLength={field.maxLength ?? 2000} value={value}
                  placeholder={preset?.example} onChange={(e) => onChange(field.key, e.target.value)} />
              )
            case 'SELECT':
              return (
                <SelectField key={field.key} label={field.label} required={field.required} error={errors[field.key]} value={value} onChange={(e) => onChange(field.key, e.target.value)}
                  options={[{ value: '', label: 'Choose an option' }, ...(field.options ?? []).map((o) => ({ value: o, label: o }))]} />
              )
            case 'DATE':
              return (
                <TextField key={field.key} {...common} type="date" value={value} min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => onChange(field.key, e.target.value)} />
              )
            case 'NUMBER':
              return (
                <TextField key={field.key} {...common} type="number" min="0" inputMode="decimal" value={value}
                  onChange={(e) => onChange(field.key, e.target.value)} />
              )
            case 'IMAGE_UPLOAD':
              return (
                <div key={field.key}>
                  <ReferenceImageUpload label={field.label} required={field.required} hint={field.helpText}
                    value={files[field.key] ?? null} onChange={(file) => onFileChange(field.key, file)} />
                  {errors[field.key] && <p className="mt-1 text-caption text-danger">{errors[field.key]}</p>}
                </div>
              )
            default:
              return (
                <TextField key={field.key} {...common} maxLength={field.maxLength ?? 200} value={value}
                  onChange={(e) => onChange(field.key, e.target.value)} />
              )
          }
        })}
      </div>
      <p className="mt-4 text-caption text-rose">Customization charges are confirmed by the owner in your quotation.</p>
    </fieldset>
  )
}
