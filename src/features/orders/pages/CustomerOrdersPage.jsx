import { Link } from 'react-router'
import { PATHS } from '../../../constants/routes.js'
import MyOrdersPage from './MyOrdersPage.jsx'

export default function CustomerOrdersPage() {
  return (
    <>
      <div className="mb-8">
        <nav aria-label="Breadcrumb" className="text-caption text-muted">
          <Link to={PATHS.HOME} className="hover:text-rose">Home</Link> / My Orders
        </nav>
        <p className="mt-6 text-caption font-semibold uppercase tracking-wide text-rose">My Orders</p>
        <h1 className="mt-2 text-4xl md:text-5xl">My Orders</h1>
        <p className="mt-3 text-body text-muted">View and manage your orders and custom requests.</p>
      </div>
      <MyOrdersPage ordersPath={PATHS.MY_ORDERS} />
    </>
  )
}
