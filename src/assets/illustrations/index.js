// Brand artwork (see docs/ASSETS.md). The hero banner and category pictures are shop photos bundled with the site;
// product photos always come from the owner's uploads through the catalog API.
import heroArt from '../photos/hero-banner.webp'
import heroArtSmall from '../photos/hero-banner-900.webp'
import authLoginArt from '../photos/auth-login.webp'
import authRegisterArt from '../photos/auth-register.webp'
import authOwnerArt from '../photos/auth-owner.webp'
import placeholderArt from './placeholder.svg'
import emptyCartArt from './empty-cart.svg'
import emptyParcelArt from './empty-parcel.svg'
import emptySearchArt from './empty-search.svg'
import logoMark from './logo-mark.svg'

const categoryArt = import.meta.glob('../photos/categories/*.webp', { eager: true, import: 'default', query: '?url' })

/** Picture for one of the shop's categories (by slug), or null for a category without one. */
export function categoryIllustration(slug) {
  return slug ? (categoryArt[`../photos/categories/${slug}.webp`] ?? null) : null
}

export { heroArt, heroArtSmall, authLoginArt, authRegisterArt, authOwnerArt, placeholderArt, emptyCartArt, emptyParcelArt, emptySearchArt, logoMark }
