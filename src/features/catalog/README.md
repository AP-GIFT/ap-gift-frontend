# catalog: Product Catalog and Owner Overview

Owner: Member 2 (GitHub Issue #3). Implemented in Module 2.

```text
catalog/
  api/         catalogApi (public products, categories, facets; owner products, categories, images, dashboard)
  components/  ProductCard (+ skeleton, grid), ProductImage, CategoryTiles, CatalogFilters, ProductGallery,
               OptionPicker, ProductDetailSlot
  hooks/       useRemote (load-by-key helper)
  owner/       A02 OwnerDashboardPage, A06 OwnerProductsPage, ProductEditorPage (+ ProductForm,
               ProductImagesManager), OwnerCategoriesPage
  pages/       C01 HomePage, C02/C03 CatalogPage (/products, /search), C04 ProductDetailPage (/products/:slug)
  slots.js     product detail integration slots for Module 3
  utils/       price, availability and label helpers
```

Rules kept by this module:

- Quotation-required products never show a price ("Quote Required"); an unknown price is never shown as zero.
- Availability comes from the backend. Until inventory (Module 6) is connected stocked products show
  "Availability confirmed by the shop", never invented stock.
- Dashboard blocks from Modules 3 to 8 show "Not connected yet" until those modules provide their data.

Module 3 integration: call `registerProductDetailSlot('purchase', Component)` and
`registerProductDetailSlot('customization', Component)` (see `slots.js`). Each component receives
`{ product, variant, quantity, onQuantityChange }`.
