import { Navigate, useLocation } from "react-router-dom"
import { useAuthStore } from "../../store/authStore"

export function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, user } = useAuthStore()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (requiredRole) {
    const isAdmin = user?.is_superuser || user?.role === "admin"
    if (requiredRole === "admin" && !isAdmin) {
      if (user?.role === "agent")  return <Navigate to="/agent" replace />
      if (user?.role === "client") return <Navigate to="/client" replace />
      return <Navigate to="/login" replace />
    }
    if (requiredRole === "agent" && user?.role !== "agent" && !isAdmin) {
      if (user?.role === "client") return <Navigate to="/client" replace />
      return <Navigate to="/dashboard" replace />
    }
    if (requiredRole === "client" && user?.role !== "client" && !isAdmin) {
      if (user?.role === "agent") return <Navigate to="/agent" replace />
      return <Navigate to="/dashboard" replace />
    }
  }

  return children
}