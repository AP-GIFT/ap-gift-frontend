import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Alert, Button } from '../../../components/ui'
import { emptySearchArt } from '../../../assets/illustrations/index.js'
import PageHeader from '../../accounts/components/PageHeader.jsx'
import { fetchCategories, fetchFacets, fetchProducts } from '../api/catalogApi.js'
import CatalogFilters from '../components/CatalogFilters.jsx'
import CategoryTiles from '../components/CategoryTiles.jsx'
import ProductCard, { ProductCardSkeleton, ProductGrid } from '../components/ProductCard.jsx'
import { useRemote } from '../hooks/useRemote.js'
import { SORTS } from '../utils/catalogFormat.js'

const PAGE_SIZE = 12
const SINGLE = ['q', 'category', 'minPrice', 'maxPrice', 'occasion', 'pricingMode', 'personalisable', 'giftBoxEligible', 'sort']
const MULTI = ['sizes', 'colors']

function readFilters(searchParams) {
  const filters = {}
  SINGLE.forEach((key) => (filters[key] = searchParams.get(key) ?? ''))
  MULTI.forEach((key) => (filters[key] = searchParams.getAll(key)))
  return filters
}

/**
 * C02 Product Catalog and C03 Search Results (desktop 14:411 / 14:472, mobile 14:1141 / 14:1201).
 * Every filter, the sort and the page live in the URL so results can be shared and bookmarked.
 */
export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const filters = useMemo(() => readFilters(searchParams), [searchParams])
  const page = Math.max(0, Number(searchParams.get('page') ?? 0) || 0)
  const query = searchParams.toString()

  const categories = useRemote(fetchCategories, 'categories')
  const facets = useRemote(() => fetchFacets(filters.category), `facets:${filters.category}`)
  const results = useRemote(() => fetchProducts({ ...filters, page, size: PAGE_SIZE }), query)

  const update = (changes) => {
    const next = { ...filters, ...changes }
    const params = new URLSearchParams()
    SINGLE.forEach((key) => next[key] && params.set(key, next[key]))
    MULTI.forEach((key) => (next[key] ?? []).forEach((v) => params.append(key, v)))
    setSearchParams(params)
  }
  const goToPage = (n) => {
    const params = new URLSearchParams(searchParams)
    if (n > 0) params.set('page', n)
    else params.delete('page')
    setSearchParams(params)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const clear = () => setSearchParams(filters.q ? { q: filters.q } : {})

  const category = categories.data?.find((c) => c.slug === filters.category)
  const searching = Boolean(filters.q)
  const data = results.data
  const filterPanel = (
    <CatalogFilters
      key={`${filters.minPrice}|${filters.maxPrice}`}
      filters={filters}
      categories={categories.data ?? []}
      facets={facets.data}
      onChange={update}
      onClear={clear}
    />
  )

  return (
    <div>
      <PageHeader
        crumbs={searching ? [{ label: 'Search' }] : category ? [{ label: 'Shop all gifts', to: '/products' }, { label: category.name }] : [{ label: 'Shop all gifts' }]}
        title={searching ? 'Find something thoughtful.' : category ? category.name : 'A gift for every kind of happy.'}
        intro={
          searching
            ? null
            : category?.description ?? 'Browse cuddly favourites, thoughtful keepsakes and made-for-you surprises. No account needed to explore.'
        }
      />
      {!searching && categories.data && <CategoryTiles categories={categories.data} activeSlug={filters.category} className="mb-10" />}

      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <aside className="hidden self-start rounded-card border border-border bg-surface p-5 lg:block">{filterPanel}</aside>

        <section aria-live="polite" aria-busy={results.loading}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {searching ? (
                <p className="text-body">
                  {data ? `${data.totalElements} ${data.totalElements === 1 ? 'match' : 'matches'}` : 'Searching'} for “{filters.q}”
                </p>
              ) : (
                <p className="text-small text-ink">
                  {data ? `${data.totalElements} ${data.totalElements === 1 ? 'product' : 'products'} · showing ${data.content.length}` : 'Loading products'}
                </p>
              )}
              <p className="mt-1 text-caption text-muted">Browse freely. Login or register only before checkout.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" className="lg:hidden" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters}>
                Filters
              </Button>
              <label className="sr-only" htmlFor="catalog-sort">Sort</label>
              <select id="catalog-sort" value={filters.sort || 'featured'} onChange={(e) => update({ sort: e.target.value === 'featured' ? '' : e.target.value })}
                className="h-9 rounded-input border border-rose bg-surface px-3 text-small text-rose">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>Sort: {s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 rounded-card border border-border bg-surface p-5 lg:hidden">
              <p className="font-display text-2xl">Refine your finds</p>
              {filterPanel}
              <Button className="mt-6 w-full" onClick={() => setShowFilters(false)}>Show results</Button>
            </div>
          )}

          <div className="mt-6">
            {results.error && (
              <Alert tone="error" title="We couldn’t load the gifts" action={<Button size="sm" variant="secondary" onClick={results.reload}>Try again</Button>}>
                {results.error.message}
              </Alert>
            )}
            {!data && results.loading && (
              <ProductGrid className="lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
              </ProductGrid>
            )}
            {data && data.content.length === 0 && (
              <div className="rounded-card border border-border bg-surface p-8 text-center">
                <img src={emptySearchArt} alt="" className="mx-auto mb-4 w-56 max-w-full rounded-card" />
                <p className="font-display text-2xl">{searching ? `No matches for “${filters.q}”` : 'No gifts match these filters'}</p>
                <p className="mt-2 text-small text-muted">Try fewer filters, a different word, or explore a category below.</p>
                <Button variant="secondary" className="mt-6" onClick={() => setSearchParams({})}>Clear search and filters</Button>
                {categories.data && <CategoryTiles categories={categories.data} className="mt-8 text-left" />}
              </div>
            )}
            {data && data.content.length > 0 && (
              <ProductGrid className={results.loading ? 'opacity-60 lg:grid-cols-3 xl:grid-cols-4' : 'lg:grid-cols-3 xl:grid-cols-4'}>
                {data.content.map((p) => <ProductCard key={p.id} product={p} />)}
              </ProductGrid>
            )}
          </div>

          {data && data.totalPages > 1 && (
            <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-4">
              <Button variant="secondary" size="sm" disabled={page === 0} onClick={() => goToPage(page - 1)}>Previous</Button>
              <span className="text-small text-muted">Page {page + 1} of {data.totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page + 1 >= data.totalPages} onClick={() => goToPage(page + 1)}>Next</Button>
            </nav>
          )}
          <p className="mt-6 text-caption text-muted">
            Prices are current selling prices in LKR. Quote-required items are priced by the owner after review.
          </p>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-card bg-rose-pale p-6 md:flex-row md:items-center">
            <div>
              <p className="font-display text-2xl">A bigger occasion in mind?</p>
              <p className="mt-1 text-small text-muted">School events, office gifting or a thoughtful celebration. Ask us about bulk purchases.</p>
            </div>
            {/* Module 3 links its bulk purchase inquiry form here. */}
            <a href="/contact" className="inline-flex h-11 items-center rounded-input border border-rose bg-surface px-5 text-button text-rose">Contact us →</a>
          </div>
          <p className="mt-6 text-caption text-muted">Allow a minimum of 3 working days. Unavailable delivery dates are shown at checkout. Custom requests require owner review.</p>
        </section>
      </div>
    </div>
  )
}
