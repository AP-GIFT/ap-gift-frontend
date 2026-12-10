import { NavLink, Outlet, useNavigate } from 'react-router'
import { PATHS } from '../constants/routes.js'
import { logoMark } from '../assets/illustrations/index.js'
import { useAuth } from '../hooks/useAuth.js'
import { cn } from '../utils/cn.js'

/**
 * Owner workspace shell (Figma 04 Owner Dashboard, A14/A15 sidebar). Entries owned by
 * other modules open an integration placeholder until that module builds its screen.
 * The sidebar and top header stay in view (sticky) while only the page content scrolls;
 * the sidebar menu scrolls on its own when it is taller than the screen.
 */
const OWNER_NAV = [
  {
    section: 'Workspace',
    items: [
      { to: PATHS.OWNER_ROOT, label: 'Dashboard', end: true },
      { to: '/owner/orders', label: 'Orders' },
    ],
  },
  {
    section: 'Business',
    items: [
      { to: '/owner/products', label: 'Products and Categories' },
      { to: '/owner/inventory', label: 'Inventory' },
      { to: '/owner/purchases', label: 'Purchases and Suppliers' },
      { to: '/owner/jobs', label: 'Customization and Outsourced Jobs' },
      { to: PATHS.OWNER_DESIGNS, label: 'Design Approvals' },
      { to: '/owner/payments', label: 'Payments' },
      { to: '/owner/delivery', label: 'Delivery Management' },
      { to: '/owner/expenses', label: 'Expenses' },
      { to: '/owner/reports', label: 'Reports' },
    ],
  },
  {
    section: 'System',
    items: [
      { to: PATHS.OWNER_SETTINGS, label: 'Settings' },
      { to: PATHS.OWNER_BACKUPS, label: 'Data Export and Backup' },
    ],
  },
]

function NavItems({ onNavigate }) {
  return OWNER_NAV.map((group) => (
    <div key={group.section} className="mt-6 first:mt-0">
      <p className="px-3 text-caption font-medium uppercase tracking-wide text-muted">{group.section}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {group.items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'block rounded-input px-3 py-2 text-small text-ink hover:bg-cream',
                  isActive && 'bg-rose-pale font-medium text-rose',
                )
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </div>
  ))
}

export default function OwnerLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const signOut = async () => {
    await logout()
    navigate(PATHS.OWNER_LOGIN)
  }

  return (
    <div className="flex min-h-dvh items-start bg-cream">
      <aside className="hidden h-dvh w-72 shrink-0 flex-col border-r border-border bg-surface lg:sticky lg:top-0 lg:flex">
        <div className="border-b border-border px-6 py-6">
          <div className="flex items-center gap-3">
            <img src={logoMark} alt="" className="size-11 shrink-0" />
            <div>
              <p className="font-display text-3xl text-rose">AP Gift</p>
              <p className="mt-1 text-caption font-semibold tracking-wide text-ink">OWNER WORKSPACE</p>
            </div>
          </div>
        </div>
        <nav aria-label="Owner" className="flex-1 overflow-y-auto px-3 py-6">
          <NavItems />
        </nav>
        <div className="flex items-center justify-between border-t border-border px-6 py-4">
          <div>
            <p className="text-label text-ink">{user?.fullName}</p>
            <p className="text-caption text-muted">Owner account</p>
          </div>
          <button type="button" onClick={signOut} className="text-caption text-muted hover:text-rose">
            Logout
          </button>
        </div>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-surface px-6">
          <details className="relative lg:hidden">
            <summary className="cursor-pointer list-none rounded-input border border-border px-3 py-2 text-label">
              Menu
            </summary>
            <nav
              aria-label="Owner mobile"
              className="absolute left-0 z-10 mt-2 max-h-[70vh] w-72 overflow-y-auto rounded-card border border-border bg-surface p-3 shadow-lg"
            >
              <NavItems />
              <button type="button" onClick={signOut} className="mt-4 px-3 text-small text-rose">
                Logout
              </button>
            </nav>
          </details>
          <span className="hidden text-label text-ink lg:inline">Owner workspace</span>
          <span className="text-small text-ink">{user?.fullName}</span>
        </header>
        <main id="main" className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
