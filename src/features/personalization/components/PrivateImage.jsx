import { useEffect, useState } from 'react'
import { cn } from '../../../utils/cn.js'
import { fetchFileBlob } from '../api/cartApi.js'

/**
 * Shows a private file (reference image or design proof). The bytes are fetched with the caller's
 * credentials, never through a public URL. PDFs get an open link instead of a preview.
 */
export default function PrivateImage({ url, alt, contentType, className }) {
  const [state, setState] = useState({ url: null, src: null, failed: false })
  useEffect(() => {
    if (!url) return undefined
    let objectUrl = null
    let active = true
    fetchFileBlob(url).then(
      (blob) => {
        objectUrl = URL.createObjectURL(blob)
        if (active) setState({ url, src: objectUrl, failed: false })
      },
      () => active && setState({ url, src: null, failed: true }),
    )
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])
  const current = state.url === url ? state : { src: null, failed: false }
  if (!url) return null
  if (current.failed) {
    return <div className={cn('flex items-center justify-center bg-cream text-caption text-muted', className)}>Image unavailable</div>
  }
  if (!current.src) return <div aria-hidden="true" className={cn('animate-pulse bg-cream', className)} />
  if (contentType === 'application/pdf') {
    return (
      <a href={current.src} target="_blank" rel="noreferrer" className={cn('flex items-center justify-center bg-cream text-small text-rose underline', className)}>
        Open PDF design
      </a>
    )
  }
  return <img src={current.src} alt={alt} className={cn('object-contain', className)} />
}
