import { useState } from 'react'
import { fetchPrivateFile } from '../api/financeApi.js'

/** Opens a private receipt in a new tab using the signed-in user's credentials (no public link exists). */
export default function PrivateFileButton({ url, label = 'View receipt', className }) {
  const [state, setState] = useState('idle')
  if (!url) return null
  async function open() {
    setState('loading')
    const tab = window.open('', '_blank')
    try {
      const blob = await fetchPrivateFile(url)
      const objectUrl = URL.createObjectURL(blob)
      if (tab) tab.location.href = objectUrl
      else window.location.assign(objectUrl)
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
      setState('idle')
    } catch {
      tab?.close()
      setState('failed')
    }
  }
  return (
    <button type="button" onClick={open} className={className ?? 'text-small font-semibold text-rose underline'}>
      {state === 'loading' ? 'Opening…' : state === 'failed' ? 'File unavailable, try again' : label}
    </button>
  )
}
