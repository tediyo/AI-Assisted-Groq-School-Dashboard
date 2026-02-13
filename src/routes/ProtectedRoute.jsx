import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/auth'
import Loader from '../components/ui/Loader'

export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const schoolId = useAuthStore((s) => s.schoolId)
  const loading = useAuthStore((s) => s.loading)
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <Loader size="lg" text="Loading..." />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // If user doesn't have a school and not already on school setup page, redirect to setup
  if (!schoolId && location.pathname !== '/school-setup') {
    return <Navigate to="/school-setup" replace />
  }

  // If user has school but is on school setup page, redirect to dashboard
  if (schoolId && location.pathname === '/school-setup') {
    return <Navigate to="/" replace />
  }

  return <Outlet />
}
