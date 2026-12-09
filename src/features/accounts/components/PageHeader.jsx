import { Link } from 'react-router'
import { PATHS } from '../../../constants/routes.js'

/** Breadcrumb, eyebrow, serif title and intro, as on the Figma customer pages. */
export default function PageHeader({ crumbs = [], eyebrow, title, intro }) {
  return (
    <div className="mb-8">
      <nav aria-label="Breadcrumb" className="text-caption text-muted">
        <Link to={PATHS.HOME} className="hover:text-rose">
          Home
        </Link>
        {crumbs.map((crumb) => (
          <span key={crumb.label}>
            {' / '}
            {crumb.to ? (
              <Link to={crumb.to} className="hover:text-rose">
                {crumb.label}
              </Link>
            ) : (
              crumb.label
            )}
          </span>
        ))}
      </nav>
      {eyebrow && <p className="mt-6 text-caption font-semibold uppercase tracking-wide text-rose">{eyebrow}</p>}
      <h1 className="mt-2 text-4xl md:text-5xl">{title}</h1>
      {intro && <p className="mt-3 text-body text-muted">{intro}</p>}
    </div>
  )
}
