import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

export function normalizeRole(role) {
  const value = String(role || '').trim().toLowerCase()
  if (value === 'admin') return 'administrator'
  return value
}

export default function RequireAuth({ role }) {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return <main className="grid min-h-screen place-items-center text-sm text-slate-600" role="status">Restoring your session…</main>
  }

  if (!user) return <Navigate to={`/login/${role}`} replace />

  const userRole = normalizeRole(user.role)
  if (userRole !== role) {
    const validRole = ['employee', 'manager', 'administrator'].includes(userRole) ? userRole : null
    return <Navigate to={validRole ? `/${validRole}/dashboard` : '/'} replace />
  }

  return <Outlet />
}
