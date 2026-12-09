import { useEffect, useRef } from 'react'
import { cn } from '../../utils/cn.js'

/** Accessible modal dialog based on the native <dialog> element. */
export default function Dialog({ open, onClose, title, children, className }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      aria-labelledby="dialog-title"
      className={cn(
        'm-auto w-[min(32rem,calc(100vw-2rem))] rounded-card border border-border bg-surface p-6 text-ink backdrop:bg-ink/40',
        className,
      )}
    >
      {open && (
        <>
          <h2 id="dialog-title" className="text-2xl">
            {title}
          </h2>
          <div className="mt-4">{children}</div>
        </>
      )}
    </dialog>
  )
}
