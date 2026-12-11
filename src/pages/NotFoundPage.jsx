import { Link } from 'react-router'
import { EmptyState } from '../components/ui'
import { emptySearchArt } from '../assets/illustrations/index.js'
// error not found
export default function NotFoundPage() {
  return (
    <EmptyState
      as="h1"
      image={emptySearchArt}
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
// import { Link } from 'react-router'
// import { EmptyState } from '../components/ui'
// import { emptySearchArt } from '../assets/illustrations/index.js'
// // error not found
// export default function NotFoundPage() {
//   return (
//     <EmptyState
//       as="h1"
//       image={emptySearchArt}
//       title="Page not found"
//       description="The page you are looking for does not exist or has moved."
//       action={
//         <Link to="/" className="text-label text-rose underline">
//           Go to the home page
//         </Link>
//       }
//     />
//   )
// }
// import { Link } from 'react-router'
// import { EmptyState } from '../components/ui'
// import { emptySearchArt } from '../assets/illustrations/index.js'
// // error not found
// export default function NotFoundPage() {
//   return (
//     <EmptyState
//       as="h1"
//       image={emptySearchArt}
//       title="Page not found"
//       description="The page you are looking for does not exist or has moved."
//       action={
//         <Link to="/" className="text-label text-rose underline">
//           Go to the home page
//         </Link>
//       }
//     />
//   )
// }
// import { Link } from 'react-router'
// import { EmptyState } from '../components/ui'
// import { emptySearchArt } from '../assets/illustrations/index.js'
// // error not found
// export default function NotFoundPage() {
//   return (
//     <EmptyState
//       as="h1"
//       image={emptySearchArt}
//       title="Page not found"
//       description="The page you are looking for does not exist or has moved."
//       action={
//         <Link to="/" className="text-label text-rose underline">
//           Go to the home page
//         </Link>
//       }
//     />
//   )
// }
