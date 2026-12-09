import { RouterProvider } from 'react-router'
import AuthProvider from './context/AuthProvider.jsx'
import { router } from './routes/router.jsx'

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
