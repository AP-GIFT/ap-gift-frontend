import { useState } from 'react'
import { placeholderArt } from '../../../assets/illustrations/index.js'
import { cn } from '../../../utils/cn.js'
import { imageSrc } from '../utils/catalogFormat.js'

/**
 * Product or category photo. Until the owner uploads one, it shows `fallbackSrc` (for example the category's
 * illustration) or a soft "photo coming soon" illustration.
 */
export default function ProductImage({ image, alt, className, eager = false, fallbackSrc }) {
  const [failed, setFailed] = useState(false)
  const src = imageSrc(image?.url)
  if (!src || failed) {
    return (
      <img
        src={fallbackSrc ?? placeholderArt}
        alt={fallbackSrc ? (alt ?? '') : `${alt ?? 'Product'} (photo coming soon)`}
        loading={eager ? 'eager' : 'lazy'}
        className={cn('bg-rose-pale object-cover', className)}
      />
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
