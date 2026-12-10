import { Link } from 'react-router'
import { Alert, Button } from '../../../components/ui'
import { useBusinessInfo } from '../../accounts/hooks/useBusinessInfo.js'
import { formatPhone } from '../../../utils/phone.js'
import { fetchCategories, fetchProducts } from '../api/catalogApi.js'
import CategoryTiles from '../components/CategoryTiles.jsx'
import ProductCard, { ProductCardSkeleton, ProductGrid } from '../components/ProductCard.jsx'
import ProductImage from '../components/ProductImage.jsx'
import { useRemote } from '../hooks/useRemote.js'
import { categoryIllustration, emptyParcelArt, heroArt, heroArtSmall } from '../../../assets/illustrations/index.js'

const OCCASION_CARDS = [
  { n: '01', occasion: 'VALENTINES', title: 'Valentine gifts', line: 'A little more love.', tone: 'bg-rose-pale' },
  { n: '02', occasion: 'BIRTHDAY', title: 'Birthday gifts', line: 'Make their day.', tone: 'bg-surface' },
  { n: '03', occasion: 'GRADUATION', title: 'Graduation gifts', line: 'Here’s to new beginnings.', tone: 'bg-cream' },
  { n: '04', occasion: 'ANNIVERSARY', title: 'Anniversary gifts', line: 'Another year, still you.', tone: 'bg-rose-pale' },
]

const GOOD_TO_KNOW = [
  ['Listed gifts, simply ordered', 'Normal products are confirmed automatically after you place an order.'],
  ['Made for you, checked with care', 'Custom orders are reviewed and confirmed by the owner.'],
  ['Your account, your order', 'Please login or register before checkout.'],
  ['A note on local delivery', 'Cakes are for nearby delivery only. Contact us to confirm your area.'],
]

const STEPS = [
  ['Browse products', 'Find something they’ll love.'],
  ['Make it yours', 'Add to cart or build a gift box.'],
  ['Place your order', 'Login / register, then order.'],
  ['Follow the joy', 'Track with your order reference and verified phone number.'],
]

/** Loads featured products, falling back to the newest ones when none are featured yet. */
async function loadHighlights() {
  const featured = await fetchProducts({ featured: true, size: 4 })
  if (featured.content.length > 0) return featured.content
  return (await fetchProducts({ sort: 'newest', size: 4 })).content
}

function FullBleed({ className, children }) {
  return (
    <section className={`-mx-4 px-4 py-12 md:-mx-8 md:px-8 md:py-16 ${className ?? ''}`}>{children}</section>
  )
}

/** C01 Homepage (desktop 6:495, mobile 6:280): categories and featured products come from the catalog API. */
export default function HomePage() {
  const categories = useRemote(fetchCategories, 'categories')
  const highlights = useRemote(loadHighlights, 'highlights')
  const { data: business } = useBusinessInfo()

  return (
    <div className="-mt-8 md:-mt-12">
      <section className="relative -mx-4 overflow-hidden bg-rose-pale md:-mx-8">
        <img
          src={heroArt}
          srcSet={`${heroArtSmall} 900w, ${heroArt} 1600w`}
          sizes="100vw"
          alt="A rose bouquet, gift boxes and cream teddy bears with satin bows"
          fetchPriority="high"
          className="absolute inset-0 hidden size-full object-cover object-right lg:block"
        />
        <div className="absolute inset-y-0 left-0 hidden w-3/5 bg-linear-to-r from-rose-pale via-rose-pale/80 to-transparent lg:block" aria-hidden="true" />
        <div className="relative px-4 py-12 md:px-8 md:py-16 lg:min-h-[32rem] lg:py-20 xl:min-h-[36rem]">
          <div className="max-w-xl lg:w-[45%]">
            <p className="text-caption font-semibold uppercase tracking-wide text-rose">
              Thoughtfully chosen. Lovingly given.
            </p>
            <h1 className="mt-4 text-5xl leading-tight md:text-6xl">Big hugs. Little surprises.</h1>
            <p className="mt-4 font-display text-2xl text-rose">Gifts made personal.</p>
            <p className="mt-4 max-w-lg text-body text-muted">
              From cuddly teddy bears to a gift box that is uniquely theirs. Find a little joy for every kind of love.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/products" className="inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white hover:bg-rose/90">
                Shop Now →
              </Link>
              <Link to="/products?giftBoxEligible=true" className="inline-flex h-11 items-center rounded-input border border-rose bg-surface px-5 text-button text-rose hover:bg-rose-pale">
                Gift box favourites
              </Link>
            </div>
            <p className="mt-6 text-caption text-muted">Made for your moments, here in Sri Lanka.</p>
          </div>
          <img
            src={heroArtSmall}
            alt=""
            className="mt-8 aspect-[16/9] w-full rounded-feature object-cover object-right lg:hidden"
          />
        </div>
      </section>


      <FullBleed className="bg-cream">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 className="text-3xl">Find their kind of happy</h2>
          <p className="text-small text-muted">A thoughtful gift starts here.</p>
        </div>
        {categories.error && <Alert tone="error" className="mt-6">{categories.error.message}</Alert>}
        {categories.data && <CategoryTiles categories={categories.data} className="mt-8" />}
      </FullBleed>

      <FullBleed className="bg-surface">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-3xl">A few lovely finds</h2>
            <p className="mt-2 text-small text-muted">A little inspiration for your next surprise.</p>
          </div>
          <Link to="/products" className="text-small font-medium text-rose hover:underline">
            Explore all gifts →
          </Link>
        </div>
        <div className="mt-8">
          {highlights.loading && !highlights.data && (
            <ProductGrid>
              {[1, 2, 3, 4].map((n) => (
                <ProductCardSkeleton key={n} />
              ))}
            </ProductGrid>
          )}
          {highlights.error && (
            <Alert tone="error" action={<Button size="sm" variant="secondary" onClick={highlights.reload}>Try again</Button>}>
              {highlights.error.message}
            </Alert>
          )}
          {highlights.data?.length === 0 && (
            <div className="rounded-card border border-dashed border-border bg-cream p-8 text-center">
              <p className="font-display text-2xl">New gifts are on their way.</p>
              <p className="mt-2 text-small text-muted">Our shelves are being filled. Please check back soon or contact us for a custom gift.</p>
            </div>
          )}
          {highlights.data?.length > 0 && (
            <ProductGrid>
              {highlights.data.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </ProductGrid>
          )}
        </div>
        <p className="mt-6 text-caption text-muted">Custom orders need owner review before they are confirmed.</p>
      </FullBleed>

      <FullBleed className="bg-cream">
        <div className="grid items-center gap-8 rounded-feature bg-rose-pale p-6 md:grid-cols-2 md:p-10">
          <ProductImage image={highlights.data?.find((p) => p.giftBoxEligible && p.image)?.image} alt="Gift box" fallbackSrc={categoryIllustration('gift-boxes')} className="aspect-[4/3] w-full rounded-card" />
          <div>
            <p className="text-caption font-semibold uppercase tracking-wide text-rose">A box full of you</p>
            <h2 className="mt-3 text-3xl md:text-4xl">Their favourites. Your personal touch.</h2>
            <p className="mt-4 text-small text-muted">
              Mix teddy bears, treats and little keepsakes. Add your message, and make a gift that feels like them.
            </p>
            {/* Module 3 replaces this link with the gift box builder route. */}
            <Link to="/products?giftBoxEligible=true" className="mt-6 inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white hover:bg-rose/90">
              See gift box items →
            </Link>
            <p className="mt-4 text-caption text-muted">Custom gift boxes are reviewed and confirmed by the owner.</p>
          </div>
        </div>
      </FullBleed>

      <FullBleed className="bg-surface">
        <h2 className="text-3xl">For every “this is for you”</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {OCCASION_CARDS.map((card) => (
            <li key={card.occasion} className={`rounded-card border border-border p-6 ${card.tone}`}>
              <p className="text-caption text-gold">{card.n} / CELEBRATE</p>
              <h3 className="mt-3 font-display text-2xl">{card.title}</h3>
              <p className="mt-3 text-small text-muted">{card.line}</p>
              <Link to={`/products?occasion=${card.occasion}`} className="mt-4 inline-block text-small text-rose hover:underline">
                Explore gifts →
              </Link>
            </li>
          ))}
        </ul>
      </FullBleed>

      <FullBleed className="bg-cream">
        <div className="grid gap-8 md:grid-cols-[2fr_3fr]">
          <div>
            <p className="text-caption font-semibold uppercase tracking-wide text-rose">Good to know</p>
            <h2 className="mt-3 text-3xl md:text-4xl">Good gifts take a little planning.</h2>
            <div className="mt-6 rounded-card bg-rose-pale p-5">
              <p className="font-medium text-rose">A little planning makes it perfect.</p>
              <p className="mt-2 text-small text-ink">
                Allow a minimum of 3 working days. Sundays and public holidays are unavailable for delivery.
              </p>
            </div>
          </div>
          <ul className="flex flex-col gap-3">
            {GOOD_TO_KNOW.map(([title, text]) => (
              <li key={title} className="rounded-input border border-border bg-surface p-4">
                <p className="text-small font-medium">{title}</p>
                <p className="mt-1 text-caption text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </FullBleed>

      <FullBleed className="bg-surface">
        <h2 className="text-3xl">From a thought to a smile</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <p className="font-display text-2xl text-rose">0{i + 1} —</p>
              <p className="mt-2 font-medium">{title}</p>
              <p className="mt-1 text-small text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </FullBleed>

      <FullBleed className="bg-cream">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-3xl">Let’s find the perfect gift.</h2>
            <p className="mt-3 text-small text-muted">Need a hand with a gift idea or a custom request? We’re happy to help.</p>
            <ul className="mt-6 flex flex-col gap-2 text-small text-muted">
              {business?.whatsappNumber && <li>Phone / WhatsApp: {formatPhone(business.whatsappNumber)}</li>}
              {business?.shopAddress && <li>Visit: {business.shopAddress}</li>}
              {business?.openingHours && <li>Business hours: {business.openingHours}</li>}
            </ul>
            <Link to="/contact" className="mt-6 inline-flex h-11 items-center rounded-input bg-rose px-5 text-button text-white hover:bg-rose/90">
              Contact us ↗
            </Link>
          </div>
          <div className="grid items-center gap-4 rounded-card bg-rose-pale p-6 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="font-display text-2xl">Already sent a little joy?</p>
              <p className="mt-3 text-small text-muted">
                Follow your gift with your order reference and phone number.
              </p>
              <Link to="/tracking" className="mt-4 inline-block text-small font-medium text-rose hover:underline">
                Track an order →
              </Link>
            </div>
            <img src={emptyParcelArt} alt="" className="hidden w-40 rounded-card sm:block" />
          </div>
        </div>
      </FullBleed>
    </div>
  )
}
