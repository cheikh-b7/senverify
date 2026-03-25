import { NavLink, useNavigate } from "react-router-dom"
import { useAuthStore } from "../../store/authStore"
import styles from "./Sidebar.module.css"
import { MdDashboard, MdUploadFile, MdHistory, MdAdminPanelSettings, MdLogout, MdBarChart, MdVerifiedUser, MdPerson } from "react-icons/md"
import clsx from "clsx"

const ADMIN_NAV = [
  {to:"/dashboard", icon:MdDashboard,         label:"Tableau de bord"},
  {to:"/verify",    icon:MdUploadFile,         label:"Verifier document"},
  {to:"/history",   icon:MdHistory,            label:"Historique"},
  {to:"/reports",   icon:MdBarChart,           label:"Rapports"},
  {to:"/admin",     icon:MdAdminPanelSettings, label:"Administration"},
]

const AGENT_NAV = [
  {to:"/agent", icon:MdVerifiedUser, label:"Verification documents"},
]

const CLIENT_NAV = [
  {to:"/client", icon:MdUploadFile, label:"Mes verifications"},
]

export function Sidebar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate("/login") }

  const navItems = user?.role === "admin" || user?.is_superuser ? ADMIN_NAV
    : user?.role === "agent" ? AGENT_NAV
    : CLIENT_NAV

  const roleLabel = user?.role === "admin" || user?.is_superuser ? "Administrateur"
    : user?.role === "agent" ? "Agent Bancaire"
    : "Client"

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <div className={styles.logoMark}><span>SV</span></div>
        <div className={styles.logoText}>
          <span className={styles.logoName}>SenVerify</span>
          <span className={styles.logoTagline}>{roleLabel}</span>
        </div>
      </div>

      <nav className={styles.nav}>
        <div className={styles.navSection}>
          <span className={styles.navLabel}>Navigation</span>
          {navItems.map(({to,icon:Icon,label}) => (
            <NavLink key={to} to={to} className={({isActive}) => clsx(styles.navItem, isActive && styles.active)}>
              <Icon size={18} className={styles.navIcon} /><span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      <div className={styles.footer}>
        {user && (
          <div className={styles.userCard}>
            <div className={styles.avatar}>{user.full_name?.[0]?.toUpperCase() || "U"}</div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user.full_name}</span>
              <span className={styles.userRole}>{roleLabel}</span>
            </div>
          </div>
        )}
        <button onClick={handleLogout} className={styles.logoutBtn}>
          <MdLogout size={16} /><span>Deconnexion</span>
        </button>
      </div>
    </aside>
  )
}