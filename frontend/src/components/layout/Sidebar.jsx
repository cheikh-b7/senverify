// frontend/src/components/layout/Sidebar.jsx
import { Link, useNavigate, useLocation } from "react-router-dom"
import { useAuthStore } from "../../store/authStore"
import styles from "./Sidebar.module.css"
import clsx from "clsx"
import {
  MdDashboard, MdVerified, MdHistory, MdBarChart, MdAdminPanelSettings,
  MdLogout, MdCloudUpload, MdDocumentScanner
} from "react-icons/md"

const navItems = {
  admin: [
    { to: "/dashboard", icon: MdDashboard, label: "Tableau de bord" },
    { to: "/verify", icon: MdDocumentScanner, label: "Vérifier document" },
    { to: "/history", icon: MdHistory, label: "Historique" },
    { to: "/reports", icon: MdBarChart, label: "Rapports" },
    { to: "/admin", icon: MdAdminPanelSettings, label: "Administration" }
  ],
  agent: [
    { to: "/agent", icon: MdVerified, label: "Vérifier documents" }
  ],
  client: [
    { to: "/client", icon: MdCloudUpload, label: "Mes vérifications" }
  ]
}

export function Sidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate("/login")
  }

  const role = user?.role === "admin" || user?.is_superuser ? "admin" : user?.role || "client"
  const items = navItems[role] || navItems.client
  
  const userRole = user?.role === "admin" || user?.is_superuser 
    ? "Administrateur" 
    : user?.role === "agent" 
      ? "Agent Bancaire" 
      : "Client"

  const getInitials = () => {
    if (user?.full_name) {
      const names = user.full_name.split(" ")
      if (names.length >= 2) {
        return (names[0][0] + names[1][0]).toUpperCase()
      }
      return user.full_name[0].toUpperCase()
    }
    return "U"
  }

  const isActive = (to) => {
    return location.pathname === to
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <div className={styles.logoMark}>
          <span>SV</span>
        </div>
        <div className={styles.logoText}>
          <span className={styles.logoName}>SenVerify</span>
          <span className={styles.logoTagline}>Sénégal</span>
        </div>
      </div>

      <nav className={styles.nav}>
        <div className={styles.navSection}>
          <span className={styles.navLabel}>Menu principal</span>
          {items.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              className={clsx(
                styles.navItem, 
                isActive(to) && styles.active
              )}
            >
              <span className={styles.navIconWrapper}>
                <Icon size={20} className={styles.navIcon} />
              </span>
              <span className={styles.navLabelText}>{label}</span>
            </Link>
          ))}
        </div>
      </nav>

      <div className={styles.footer}>
        {user && (
          <div className={styles.userCard}>
            <div className={styles.avatar}>
              {getInitials()}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user.full_name}</span>
              <span className={styles.userRole}>{userRole}</span>
            </div>
          </div>
        )}
        <button onClick={handleLogout} className={styles.logoutBtn}>
          <MdLogout size={18} />
          <span>Déconnexion</span>
        </button>
      </div>
    </aside>
  )
}