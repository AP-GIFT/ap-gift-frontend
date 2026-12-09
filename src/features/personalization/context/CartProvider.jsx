import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ROLES } from '../../../constants/roles.js'
import { useAuth } from '../../../hooks/useAuth.js'
import * as cartApi from '../api/cartApi.js'
import { CartContext } from './cartContext.js'

/**
 * Holds the cart for the header badge and cart pages. Guests keep their cart in an HttpOnly cookie;
 * when a customer signs in or registers, the guest cart is merged into their account cart once, so
 * nothing added before login is lost. The owner account has no cart.
 */
export default function CartProvider({ children }) {
  const { status, user } = useAuth()
  const [cart, setCart] = useState(null)
  const [error, setError] = useState(null)
  const [notices, setNotices] = useState([])
  const mergedFor = useRef(null)
  const isOwner = status === 'authenticated' && user?.role === ROLES.OWNER

  const accept = useCallback((data) => {
    setCart(data)
    setError(null)
    if (data?.notices?.length) setNotices(data.notices)
    return data
  }, [])

  const refresh = useCallback(() => {
    if (isOwner) return Promise.resolve(null)
    return cartApi.getCart().then(accept, (e) => {
      setError(e)
      return null
    })
  }, [accept, isOwner])

  useEffect(() => {
    if (status === 'loading' || isOwner) return
    let active = true
    const load = status === 'authenticated' && mergedFor.current !== user?.id
      ? cartApi.mergeCart().then((data) => {
          mergedFor.current = user?.id
          return data
        })
      : cartApi.getCart()
    load.then((data) => active && accept(data), (e) => active && setError(e))
    return () => {
      active = false
    }
  }, [status, user?.id, isOwner, accept])

  /** Runs a cart-changing call and stores the returned cart. Errors are re-thrown for the form. */
  const run = useCallback((call) => call().then(accept), [accept])

  const value = useMemo(
    () => ({
      cart,
      error,
      notices,
      dismissNotices: () => setNotices([]),
      disabled: isOwner,
      count: cart?.itemCount ?? 0,
      refresh,
      setCart: accept,
      addItem: (body) => run(() => cartApi.addCartItem(body)),
      updateItem: (id, body) => run(() => cartApi.updateCartItem(id, body)),
      removeItem: (id) => run(() => cartApi.removeCartItem(id)),
    }),
    [cart, error, notices, isOwner, refresh, accept, run],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
