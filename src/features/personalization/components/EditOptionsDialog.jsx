import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, SelectField, Spinner } from '../../../components/ui'
import { fetchProduct } from '../../catalog/api/catalogApi.js'
import { formatPrice } from '../../catalog/utils/catalogFormat.js'
import { customizationPayload, validateCustomization } from '../utils/customization.js'
import CustomizationFields from './CustomizationFields.jsx'

/** "Edit Options" / "Edit Customization" for a cart line: change variant and personalization values. */
export default function EditOptionsDialog({ line, onClose, onSave }) {
  const [product, setProduct] = useState(null)
  const [variantId, setVariantId] = useState(line.variantId)
  const [values, setValues] = useState(() => Object.fromEntries(line.customization.filter((c) => !c.file).map((c) => [c.key, c.value ?? ''])))
  const [files, setFiles] = useState(() => Object.fromEntries(line.customization.filter((c) => c.file).map((c) => [c.key, c.file])))
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    fetchProduct(line.productSlug).then((p) => active && setProduct(p), (e) => active && setFailure(e))
    return () => {
      active = false
    }
  }, [line.productSlug])

  const canEdit = product && (product.variants.length > 1 || (product.customizationFields ?? []).length > 0)

  const save = async () => {
    if (!canEdit) return
    const found = validateCustomization(product, values, files)
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    setFailure(null)
    try {
      const body = { variantId }
      if ((product.customizationFields ?? []).length > 0) body.customization = customizationPayload(product, values, files)
      await onSave(body)
      onClose()
    } catch (e) {
      setFailure(e)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open onClose={onClose} title={`Edit ${line.productName}`}>
      {!product && !failure && <Spinner label="Loading options" />}
      {product && (
        canEdit ? (
          <div className="flex flex-col gap-4">
            {product.variants.length > 1 && (
              <SelectField label="Option" value={variantId} onChange={(e) => setVariantId(Number(e.target.value))}
                options={product.variants.map((v) => ({
                  value: v.id,
                  label: `${[v.size, v.color].filter(Boolean).join(' · ') || v.sku}${v.price ? ` · ${formatPrice(v.price)}` : ''}${v.availability === 'OUT_OF_STOCK' ? ' (out of stock)' : ''}`,
                }))} />
            )}
            <CustomizationFields product={product} values={values} files={files} errors={errors}
              onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} onFileChange={(k, f) => setFiles((s) => ({ ...s, [k]: f }))} />
          </div>
        ) : (
          <p className="text-small text-muted">This gift has no options to change. Remove it to choose a different gift.</p>
        )
      )}
      {failure && <Alert tone="error" className="mt-4">{failure.message}</Alert>}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button onClick={save} disabled={!canEdit || busy}>{busy ? 'Saving…' : 'Save Changes'}</Button>
      </div>
    </Dialog>
  )
}
