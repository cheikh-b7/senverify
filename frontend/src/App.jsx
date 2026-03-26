// frontend/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom"
import { Toaster } from "react-hot-toast"
import { Sidebar } from "./components/layout/Sidebar"
import { Navbar } from "./components/layout/Navbar"
import { ProtectedRoute } from "./components/auth/ProtectedRoute"
import { LoginPage } from "./pages/LoginPage"
import { RegisterPage } from "./pages/RegisterPage"
import { DashboardPage } from "./pages/DashboardPage"
import { VerifyPage } from "./pages/VerifyPage"
import { HistoryPage } from "./pages/HistoryPage"
import { AdminPage } from "./pages/AdminPage"
import { AgentPage } from "./pages/AgentPage"
import { ClientPage } from "./pages/ClientPage"
import { useAuthStore } from "./store/authStore"
import { LandingPage } from "./pages/LandingPage"

function AppLayout() {
  return (
    <div className="page-layout">
      <Sidebar />
      <div className="main-content">
        <Navbar />
        <Outlet />
      </div>
    </div>
  )
}

function HomeRedirect() {
  const { isAuthenticated, user } = useAuthStore()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role === "client") return <Navigate to="/client" replace />
  if (user?.role === "agent") return <Navigate to="/agent" replace />
  return <Navigate to="/dashboard" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            fontFamily: "var(--font-body)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-lg)",
            fontSize: "0.9rem"
          },
          success: {
            iconTheme: {
              primary: "var(--green-500)",
              secondary: "#fff"
            }
          }
        }}
      />
      <Routes>
        {/* Page d'accueil = VerifyPage */}
        <Route path="/" element={<LandingPage />} />

        {/* Routes publiques */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/home" element={<HomeRedirect />} />

        {/* Routes protégées avec layout (Sidebar + Navbar) - UNIQUEMENT pour connectés */}
        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          {/* Pages spécifiques selon les rôles */}
          <Route path="/dashboard" element={<ProtectedRoute requiredRole="admin"><DashboardPage /></ProtectedRoute>} />
          <Route path="/verify" element={<ProtectedRoute requiredRole="admin"><VerifyPage /></ProtectedRoute>} />
          <Route path="/history" element={<ProtectedRoute requiredRole="admin"><HistoryPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute requiredRole="admin"><DashboardPage /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminPage /></ProtectedRoute>} />
          <Route path="/agent" element={<ProtectedRoute requiredRole="agent"><AgentPage /></ProtectedRoute>} />
          <Route path="/client" element={<ProtectedRoute requiredRole="client"><ClientPage /></ProtectedRoute>} />
        </Route>

        {/* Route 404 - redirige vers l'accueil */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}