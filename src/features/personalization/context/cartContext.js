import { createContext, useContext } from 'react'

export const CartContext = createContext(null)

/** Cart state and actions for the customer site (provided by CartProvider in CustomerLayout). */
export function useCart() {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used inside CartProvider')
  return value
}
