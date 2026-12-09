import { Link } from 'react-router'
import { Card } from '../components/ui'
import { PATHS } from '../constants/routes.js'

/** Temporary page shown until the owning module implements the real screen. */
export default function PlaceholderPage({ title }) {
  return (
    <Card className="mx-auto max-w-xl text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-muted">
        The project foundation is in place. This screen is built by its feature module later.
      </p>
      <Link to={PATHS.SETUP} className="mt-6 inline-block text-label text-rose underline">
        Open the setup check
      </Link>
    </Card>
  )
}
