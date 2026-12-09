import { useState } from 'react'
import { cn } from '../../../utils/cn.js'
import { imageSrc } from '../utils/catalogFormat.js'

/** Product photo with a soft placeholder when the owner has not uploaded one yet. */
export default function ProductImage({ image, alt, className, eager = false }) {
  const [failed, setFailed] = useState(false)
  const src = imageSrc(image?.url)
  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt ?? 'Product'} (photo coming soon)`}
        className={cn('flex items-center justify-center bg-rose-pale text-center', className)}
      >
        <span className="font-display text-xl text-rose/70">AP Gift</span>
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={image?.altText ?? alt ?? ''}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  )
}
