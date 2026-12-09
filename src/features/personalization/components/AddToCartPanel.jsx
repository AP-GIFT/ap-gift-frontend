import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert, Button } from '../../../components/ui'
import { addGiftBoxItem, getCurrentGiftBox, startGiftBox } from '../api/cartApi.js'
import { useCart } from '../context/cartContext.js'
import { customizationPayload, validateCustomization } from '../utils/customization.js'
import CustomizationFields from './CustomizationFields.jsx'
import QuantityStepper from './QuantityStepper.jsx'
import StateNotice from './StateNotice.jsx'

const MAX_QUANTITY = 20

/**
 * C04 purchase area (registered in the catalog's product detail slot): quantity, personalization,
 * Add to Cart / custom request, Buy Now and Add to Gift Box, with the Figma feedback states.
 */
export default function AddToCartPanel({ product, variant, quantity, onQuantityChange }) {
  const cart = useCart()
  const navigate = useNavigate()
  const [values, setValues] = useState({})
  const [files, setFiles] = useState({})
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(null)
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState(null)

  const quote = product.pricingMode === 'QUOTATION_REQUIRED'
  const payload = customizationPayload(product, values, files)
  const customized = Object.keys(payload).length > 0
  const custom = quote || customized
  const needsVariant = !variant
  const outOfStock = variant?.availability === 'OUT_OF_STOCK'

  if (cart.disabled) {
    return <p className="mt-6 rounded-input bg-cream p-3 text-small text-muted">The owner account cannot place orders. Sign in as a customer to shop.</p>
  }

  const submit = async (mode) => {
    setFailure(null)
    setResult(null)
    if (needsVariant) {
      setFailure({ message: 'Choose the size and colour first. Each option can have its own price.' })
      return
    }
    if (mode !== 'box') {
      const found = validateCustomization(product, values, files)
      setErrors(found)
      if (Object.keys(found).length) {
        setFailure({ message: 'A little more information, please. Complete the required fields before continuing.' })
        return
      }
    }
    setBusy(mode)
    try {
      if (mode === 'box') {
        const box = (await getCurrentGiftBox()) ?? (await startGiftBox())
        await addGiftBoxItem(box.itemId, { variantId: variant.id, quantity })
        await cart.refresh()
        setResult('box')
      } else {
        await cart.addItem({ variantId: variant.id, quantity, customization: payload })
        if (mode === 'buy') navigate('/cart')
        else setResult(custom ? 'custom' : 'added')
      }
    } catch (e) {
      setFailure(e)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="mt-6">
      <CustomizationFields
        product={product}
        values={values}
        files={files}
        errors={errors}
        onChange={(key, value) => setValues((v) => ({ ...v, [key]: value }))}
        onFileChange={(key, file) => setFiles((f) => ({ ...f, [key]: file }))}
      />

      <div className="mt-6 flex items-center justify-between">
        <span className="text-label">Quantity</span>
        <QuantityStepper value={quantity} onChange={onQuantityChange} max={MAX_QUANTITY} />
      </div>
      {needsVariant && product.variants.length > 1 && (
        <p className="mt-3 rounded-input bg-cream p-3 text-caption text-muted">ⓘ Choose a size and colour to add this gift. Each option has its own price and availability.</p>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Button onClick={() => submit('cart')} disabled={busy !== null || outOfStock}>
          {busy === 'cart' ? 'Adding…' : custom ? 'Add Custom Request' : 'Add to Cart'}
        </Button>
        <Button variant="secondary" onClick={() => submit('buy')} disabled={busy !== null || outOfStock}>
          {busy === 'buy' ? 'Adding…' : 'Buy Now'}
        </Button>
      </div>
      {product.giftBoxEligible && !quote && (
        <Button variant="secondary" className="mt-3 w-full" onClick={() => submit('box')} disabled={busy !== null || outOfStock}>
          {busy === 'box' ? 'Adding…' : 'Add to Gift Box'}
        </Button>
      )}
      {outOfStock && <p className="mt-2 text-caption text-danger">! This option is out of stock. Choose another option or send a special item request.</p>}
      {custom && !result && (
        <p className="mt-2 text-caption text-muted">This is a request, not an automatically confirmed order. The owner reviews it and sends a quotation; unknown charges are never counted as zero.</p>
      )}

      {failure && <Alert tone="error" className="mt-4">{failure.message}</Alert>}
      {result === 'added' && (
        <StateNotice tone="success" title="Added to your cart" className="mt-4"
          action={<div className="flex gap-3"><Link className="text-button text-rose underline" to="/cart">View Cart</Link><Link className="text-button text-muted" to="/products">Continue Shopping</Link></div>}>
          Your known subtotal has been updated. Delivery is calculated at checkout.
        </StateNotice>
      )}
      {result === 'custom' && (
        <StateNotice tone="success" title="Custom request added" className="mt-4"
          action={<Link className="text-button text-rose underline" to="/cart">View Cart</Link>}>
          The owner will review your details and confirm the price and delivery. You must accept the quotation before the order is confirmed.
        </StateNotice>
      )}
      {result === 'box' && (
        <StateNotice tone="success" title="Gift added to your box" className="mt-4"
          action={<Link className="text-button text-rose underline" to="/gift-box">Continue building your gift box</Link>}>
          Keep choosing their favourites.
        </StateNotice>
      )}
    </div>
  )
}

/** Registered for the customization slot so the catalog's read-only field list is replaced by the form above. */
export function CustomizationSlot() {
  return null
}
