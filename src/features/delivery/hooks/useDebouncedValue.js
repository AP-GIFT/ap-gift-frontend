import { useEffect, useState } from 'react'

/** The value, updated only after it has stopped changing for `delay` ms (avoids one request per keystroke). */
export default function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
