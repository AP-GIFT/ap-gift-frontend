import { createElement } from 'react'
import { productDetailSlot } from '../slots.js'

/** Renders the Module 3 component registered for a product detail slot, or the fallback. */
export default function ProductDetailSlot({ name, fallback = null, ...props }) {
  const Component = productDetailSlot(name)
  return Component ? createElement(Component, props) : fallback
}
