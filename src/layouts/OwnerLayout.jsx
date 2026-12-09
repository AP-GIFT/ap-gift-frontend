import { Link, Outlet } from 'react-router'
import { PATHS } from '../constants/routes.js'

/**
 * Owner dashboard shell (desktop first). Sidebar links are added by each module
 * when its owner screens are implemented.
 */
export default function OwnerLayout() {
  return (
    <div className="flex min-h-dvh bg-cream">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface p-6 lg:flex">
        <Link to={PATHS.OWNER_ROOT} className="font-display text-lg font-bold text-rose">
          AP Gift Owner
        </Link>
        <nav aria-label="Owner" className="mt-8 flex flex-col gap-1 text-small text-muted">
          {/* Module navigation goes here */}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center border-b border-border bg-surface px-6">
          <span className="text-label text-muted">Owner dashboard</span>
        </header>
        <main id="main" className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
