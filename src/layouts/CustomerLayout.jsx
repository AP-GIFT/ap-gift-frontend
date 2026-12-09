import { Link, Outlet } from 'react-router'
import { PATHS } from '../constants/routes.js'

/**
 * Customer site shell (responsive, mobile first: 390px and 1440px reference frames).
 * Navigation items are added by the modules that own them (catalog, cart, accounts).
 */
export default function CustomerLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-cream">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:p-4">
        Skip to content
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-desktop items-center justify-between px-4 md:px-8">
          <Link to={PATHS.HOME} className="font-display text-xl font-bold text-rose">
            AP Gift and Teddy Bears
          </Link>
          <nav aria-label="Main" className="text-small text-muted">
            {/* Module navigation goes here */}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-desktop flex-1 px-4 py-8 md:px-8 md:py-12">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto w-full max-w-desktop px-4 py-6 text-caption text-muted md:px-8">
          AP Gift and Teddy Bears, Maho, Sri Lanka
        </div>
      </footer>
    </div>
  )
}
