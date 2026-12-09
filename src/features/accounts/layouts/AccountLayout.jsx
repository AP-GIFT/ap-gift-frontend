import { NavLink, Outlet, useNavigate } from 'react-router'
import { PATHS } from '../../../constants/routes.js'
import { useAuth } from '../../../hooks/useAuth.js'
import { cn } from '../../../utils/cn.js'
import PageHeader from '../components/PageHeader.jsx'

const ACCOUNT_NAV = [
  { to: PATHS.ACCOUNT, label: 'Overview', end: true },
  { to: PATHS.ACCOUNT_PROFILE, label: 'Personal Information' },
  { to: PATHS.ACCOUNT_ADDRESSES, label: 'Saved Addresses' },
  { to: PATHS.ACCOUNT_PASSWORD, label: 'Change Password' },
  { to: PATHS.ACCOUNT_DESIGNS, label: 'Design Approvals' }, // Module 3
  { to: PATHS.ACCOUNT_ORDERS, label: 'My Orders' }, // Module 4 slot
  { to: PATHS.ACCOUNT_REQUESTS, label: 'Custom Requests' }, // Module 5 slot (custom quotations)
]

/** C16 My Account shell: side navigation on desktop, horizontal scroller on mobile. */
export default function AccountLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function signOut() {
    await logout()
    navigate(PATHS.HOME, { replace: true })
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'My Account' }]}
        eyebrow="My account"
        title={`Hello, ${user.fullName.split(' ')[0]}`}
        intro="Manage your details, saved addresses and sign-in security."
      />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account" className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
          {ACCOUNT_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-input px-4 py-3 text-label transition-colors',
                  isActive ? 'bg-rose text-white' : 'text-ink hover:bg-rose-pale',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="whitespace-nowrap rounded-input px-4 py-3 text-left text-label text-danger hover:bg-danger-pale"
          >
            Log Out
          </button>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </>
  )
}
