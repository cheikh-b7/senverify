import { useState } from "react"
import styles from "./Navbar.module.css"
import { MdSearch, MdNotifications, MdClose, MdCheckCircle } from "react-icons/md"
import { useAuthStore } from "../../store/authStore"
import { useNotifications } from "../../hooks/useNotifications"
import { formatDate } from "../../utils/formatters"
import clsx from "clsx"

export function Navbar() {
  const { user } = useAuthStore()
  const { notifications, unreadCount, markAllRead } = useNotifications()
  const [showNotifs, setShowNotifs] = useState(false)

  const toggleNotifs = () => {
    setShowNotifs(p => !p)
    if (!showNotifs && unreadCount > 0) markAllRead()
  }

  return (
    <header className={styles.navbar}>
      <div className={styles.left}>
        <div className={styles.searchBar}>
          <MdSearch size={18} className={styles.searchIcon} />
          <input type="text" placeholder="Rechercher un document..." />
        </div>
      </div>

      <div className={styles.right}>
        <div className={styles.notifWrap}>
          <button className={styles.iconBtn} onClick={toggleNotifs}>
            <MdNotifications size={20} />
            {unreadCount > 0 && (
              <span className={styles.badge}>{unreadCount > 9 ? "9+" : unreadCount}</span>
            )}
          </button>

          {showNotifs && (
            <div className={styles.notifPanel}>
              <div className={styles.notifHeader}>
                <span>Notifications</span>
                <div className={styles.notifActions}>
                  {notifications.length > 0 && (
                    <button className={styles.markRead} onClick={markAllRead}>
                      <MdCheckCircle size={14} /> Tout lire
                    </button>
                  )}
                  <button className={styles.closeBtn} onClick={() => setShowNotifs(false)}>
                    <MdClose size={16} />
                  </button>
                </div>
              </div>
              <div className={styles.notifList}>
                {notifications.length === 0 ? (
                  <div className={styles.notifEmpty}>
                    <span>🔔</span>
                    <p>Aucune notification</p>
                  </div>
                ) : (
                  notifications.map(n => (
                    <div key={n.id} className={clsx(styles.notifItem, !n.read && styles.notifUnread, styles["notif_"+n.type])}>
                      <div className={styles.notifTitle}>{n.title}</div>
                      <div className={styles.notifMsg}>{n.message}</div>
                      <div className={styles.notifTime}>{formatDate(n.time)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className={styles.userChip}>
          <div className={styles.avatar}>{user?.full_name?.[0]?.toUpperCase() || "U"}</div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.full_name?.split(" ")[0] || "Utilisateur"}</span>
            <span className={styles.userRole}>{user?.role || "user"}</span>
          </div>
        </div>
      </div>
    </header>
  )
}