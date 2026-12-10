// Original illustrations drawn for AP Gift (see docs/ASSETS.md). They are brand artwork, not product photos:
// real product photos always come from the owner's uploads through the catalog API.
import heroArt from './hero.svg'
import placeholderArt from './placeholder.svg'
import emptyCartArt from './empty-cart.svg'
import emptyParcelArt from './empty-parcel.svg'
import emptySearchArt from './empty-search.svg'
import logoMark from './logo-mark.svg'

const categoryArt = import.meta.glob('./categories/*.svg', { eager: true, import: 'default', query: '?url' })

/** Illustration for one of the shop's categories (by slug), or null for a category without artwork. */
export function categoryIllustration(slug) {
  return slug ? (categoryArt[`./categories/${slug}.svg`] ?? null) : null
}

export { heroArt, placeholderArt, emptyCartArt, emptyParcelArt, emptySearchArt, logoMark }
