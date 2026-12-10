import { useState } from 'react'
import { cn } from '../../../utils/cn.js'
import ProductImage from './ProductImage.jsx'

/** Main photo plus thumbnails. Prefers the photo linked to the selected option. */
export default function ProductGallery({ images, name, selectedVariantId }) {
  const [chosen, setChosen] = useState(null)
  const variantImage = images.find((i) => i.variantId && i.variantId === selectedVariantId)
  const current = images.find((i) => i.id === chosen) ?? variantImage ?? images[0]
  return (
    <div>
      <ProductImage image={current} alt={name} eager className="aspect-square w-full rounded-card" />
      {images.length > 1 && (
        <ul className="mt-3 flex gap-3 overflow-x-auto">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setChosen(image.id)}
                aria-label={`Show photo ${index + 1} of ${images.length}`}
                aria-pressed={current?.id === image.id}
                className={cn('block overflow-hidden rounded-input border-2', current?.id === image.id ? 'border-rose' : 'border-transparent')}
              >
                <ProductImage image={image} alt="" className="size-20" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
