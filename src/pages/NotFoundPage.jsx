import { Link } from 'react-router'
import { EmptyState } from '../components/ui'

export default function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you are looking for does not exist or has moved."
      action={
        <Link to="/" className="text-label text-rose underline">
          Go to the home page
        </Link>
      }
    />
  )
}
