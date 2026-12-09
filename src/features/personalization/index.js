import { registerProductDetailSlot } from '../catalog/slots.js'
import AddToCartPanel, { CustomizationSlot } from './components/AddToCartPanel.jsx'

/** Module 3 start-up: plugs the cart and personalization UI into the product details page (C04). */
registerProductDetailSlot('purchase', AddToCartPanel)
registerProductDetailSlot('customization', CustomizationSlot)
