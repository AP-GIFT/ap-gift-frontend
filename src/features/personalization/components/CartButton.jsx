import { Link } from 'react-router'
import { useCart } from '../context/cartContext.js'

/** Header cart button with item count. */
export default function CartButton() {
  const { count, disabled } = useCart()
  if (disabled) return null
  return (
    <Link to="/cart" className="inline-flex h-11 items-center gap-2 rounded-input bg-cream px-4 text-small text-rose hover:bg-rose-pale" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>
      Cart
      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose px-1 text-caption text-white">{count}</span>
    </Link>
  )
}
