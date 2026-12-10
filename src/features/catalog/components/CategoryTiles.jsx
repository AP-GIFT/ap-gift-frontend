import { Link } from 'react-router'
import { cn } from '../../../utils/cn.js'
import { categoryIllustration } from '../../../assets/illustrations/index.js'
import ProductImage from './ProductImage.jsx'

/** Category shortcuts (C01 "Find their kind of happy", C02 category strip). */
export default function CategoryTiles({ categories, activeSlug, className }) {
  return (
    <ul className={cn('flex gap-3 overflow-x-auto pb-2 md:grid md:grid-cols-5 md:overflow-visible xl:grid-cols-10', className)}>
      {categories.map((category) => (
        <li key={category.id} className="w-28 shrink-0 md:w-auto">
          <Link
            to={`/products?category=${category.slug}`}
            aria-current={activeSlug === category.slug ? 'page' : undefined}
            className={cn(
              'flex h-full flex-col gap-2 rounded-card border bg-surface p-2 text-small text-ink hover:border-rose',
              activeSlug === category.slug ? 'border-rose' : 'border-border',
            )}
          >
            <ProductImage
              image={category.imageUrl ? { url: category.imageUrl, altText: category.name } : null}
              alt={category.name}
              fallbackSrc={categoryIllustration(category.slug)}
              className="aspect-[4/3] w-full rounded-input"
            />
            <span className="px-1 pb-1 leading-tight">{category.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
