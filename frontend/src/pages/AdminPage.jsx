// frontend/src/pages/AdminPage.jsx
import { useEffect, useState } from "react"
import { useAuthStore } from "../store/authStore"
import api from "../services/api"
import { Button } from "../components/ui/Button"
import { formatDate } from "../utils/formatters"
import toast, { Toaster } from "react-hot-toast"
import { 
  MdAdminPanelSettings, MdDelete, MdPersonAdd, MdRefresh, 
  MdVerified, MdEmail, MdBusiness, MdCalendarToday, 
  MdLogin, MdClose, MdCheck, MdPeople, MdPerson,
  MdMoreVert, MdEdit, MdBlock, MdCheckCircle, MdCancel,
  MdSearch, MdFilterList, MdDownload, MdPrint
} from "react-icons/md"
import styles from "./AdminPage.module.css"

export function AdminPage() {
  const { user: me } = useAuthStore()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [form, setForm] = useState({email:"",full_name:"",password:"",role:"agent",organization:""})
  const [creating, setCreating] = useState(false)

  const set = (k) => (e) => setForm(f => ({...f,[k]:e.target.value}))

  const fetchUsers = async () => {
    setLoading(true)
    try { 
      const {data} = await api.get("/admin/users")
      setUsers(data) 
    } catch { 
      toast.error("Erreur chargement des utilisateurs") 
    } finally { 
      setLoading(false) 
    }
  }

  const createUser = async (e) => {
    e.preventDefault()
    if (!form.email || !form.full_name || !form.password) {
      toast.error("Veuillez remplir tous les champs obligatoires")
      return
    }
    setCreating(true)
    try {
      await api.post("/api/v1/auth/register", { ...form, role: form.role })
      toast.success("Utilisateur créé avec succès")
      setShowForm(false)
      setForm({email:"",full_name:"",password:"",role:"agent",organization:""})
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur lors de la création")
    } finally { 
      setCreating(false) 
    }
  }

  const toggleActive = async (u) => {
    try {
      await api.patch("/admin/users/" + u.id, { is_active: !u.is_active })
      toast.success(u.is_active ? "Compte désactivé" : "Compte activé")
      fetchUsers()
    } catch { 
      toast.error("Erreur lors de la modification") 
    }
  }

  const deleteUser = async (u) => {
    if (!confirm(`Supprimer définitivement ${u.full_name} ? Cette action est irréversible.`)) return
    try { 
      await api.delete("/admin/users/" + u.id)
      toast.success("Utilisateur supprimé")
      fetchUsers() 
    } catch { 
      toast.error("Erreur lors de la suppression") 
    }
  }

  useEffect(() => { fetchUsers() }, [])

  // Filter users
  const filteredUsers = users.filter(u => {
    const matchSearch = !searchTerm || 
      u.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchRole = roleFilter === "all" || u.role === roleFilter || (roleFilter === "superadmin" && u.is_superuser)
    const matchStatus = statusFilter === "all" || (statusFilter === "active" && u.is_active) || (statusFilter === "inactive" && !u.is_active)
    return matchSearch && matchRole && matchStatus
  })

  const admins = users.filter(u => u.role === "admin" || u.is_superuser)
  const agents = users.filter(u => u.role === "agent")
  const clients = users.filter(u => u.role === "client")
  const activeUsers = users.filter(u => u.is_active).length

  const getRoleBadgeClass = (user) => {
    if (user.is_superuser) return "roleSuperAdmin"
    if (user.role === "admin") return "roleAdmin"
    if (user.role === "agent") return "roleAgent"
    if (user.role === "client") return "roleClient"
    return "roleDefault"
  }

  const getRoleLabel = (user) => {
    if (user.is_superuser) return "Super Admin"
    if (user.role === "admin") return "Administrateur"
    if (user.role === "agent") return "Agent"
    if (user.role === "client") return "Client"
    return user.role
  }

  const getRoleIcon = (user) => {
    if (user.is_superuser) return <MdAdminPanelSettings size={14} />
    if (user.role === "admin") return <MdAdminPanelSettings size={14} />
    if (user.role === "agent") return <MdPeople size={14} />
    if (user.role === "client") return <MdPerson size={14} />
    return <MdPerson size={14} />
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon}>
            <MdAdminPanelSettings size={32} />
          </div>
          <div className={styles.headerInfo}>
            <h1>Gestion des utilisateurs</h1>
            <p>Gérez les comptes, les rôles et les permissions</p>
          </div>
        </div>
        <div className={styles.headerRight}>
          <Button 
            variant="outline" 
            icon={<MdRefresh />} 
            onClick={fetchUsers}
            disabled={loading}
          >
            Actualiser
          </Button>
          <Button 
            icon={<MdPersonAdd />} 
            onClick={() => setShowForm(!showForm)}
            className={styles.primaryBtn}
          >
            Nouvel utilisateur
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={styles.statsGrid}>
        <div className={`${styles.statCard} ${styles.statTotal}`}>
          <div className={styles.statIcon}><MdPeople size={24} /></div>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{users.length}</span>
            <span className={styles.statLabel}>Total utilisateurs</span>
          </div>
        </div>
        <div className={`${styles.statCard} ${styles.statAdmins}`}>
          <div className={styles.statIcon}><MdAdminPanelSettings size={24} /></div>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{admins.length}</span>
            <span className={styles.statLabel}>Administrateurs</span>
          </div>
        </div>
        <div className={`${styles.statCard} ${styles.statAgents}`}>
          <div className={styles.statIcon}><MdPeople size={24} /></div>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{agents.length}</span>
            <span className={styles.statLabel}>Agents</span>
          </div>
        </div>
        <div className={`${styles.statCard} ${styles.statClients}`}>
          <div className={styles.statIcon}><MdPerson size={24} /></div>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{clients.length}</span>
            <span className={styles.statLabel}>Clients</span>
          </div>
        </div>
        <div className={`${styles.statCard} ${styles.statActive}`}>
          <div className={styles.statIcon}><MdCheckCircle size={24} /></div>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{activeUsers}</span>
            <span className={styles.statLabel}>Actifs</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filtersBar}>
        <div className={styles.searchWrapper}>
          <MdSearch className={styles.searchIcon} />
          <input 
            type="text" 
            placeholder="Rechercher par nom ou email..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className={styles.filterWrapper}>
          <MdFilterList className={styles.filterIcon} />
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="all">Tous les rôles</option>
            <option value="superadmin">Super Admin</option>
            <option value="admin">Administrateur</option>
            <option value="agent">Agent</option>
            <option value="client">Client</option>
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">Tous les statuts</option>
            <option value="active">Actifs</option>
            <option value="inactive">Inactifs</option>
          </select>
        </div>
      </div>

      {/* Create User Form */}
      {showForm && (
        <div className={styles.formModal}>
          <div className={styles.formModalContent}>
            <div className={styles.formModalHeader}>
              <h3>Créer un nouvel utilisateur</h3>
              <button className={styles.closeModalBtn} onClick={() => setShowForm(false)}>
                <MdClose size={20} />
              </button>
            </div>
            <form onSubmit={createUser}>
              <div className={styles.formGrid}>
                <div className={styles.formField}>
                  <label>Nom complet</label>
                  <div className={styles.inputGroup}>
                    <MdPerson className={styles.inputIcon} />
                    <input 
                      type="text" 
                      placeholder="Mamadou WADE" 
                      value={form.full_name} 
                      onChange={set("full_name")} 
                      required 
                    />
                  </div>
                </div>
                <div className={styles.formField}>
                  <label>Email</label>
                  <div className={styles.inputGroup}>
                    <MdEmail className={styles.inputIcon} />
                    <input 
                      type="email" 
                      placeholder="agent@senverify.sn" 
                      value={form.email} 
                      onChange={set("email")} 
                      required 
                    />
                  </div>
                </div>
                <div className={styles.formField}>
                  <label>Mot de passe</label>
                  <div className={styles.inputGroup}>
                    <MdVerified className={styles.inputIcon} />
                    <input 
                      type="password" 
                      placeholder="••••••••" 
                      value={form.password} 
                      onChange={set("password")} 
                      required 
                    />
                  </div>
                </div>
                <div className={styles.formField}>
                  <label>Organisation</label>
                  <div className={styles.inputGroup}>
                    <MdBusiness className={styles.inputIcon} />
                    <input 
                      type="text" 
                      placeholder="Banque / Ministère" 
                      value={form.organization} 
                      onChange={set("organization")} 
                    />
                  </div>
                </div>
                <div className={styles.formField}>
                  <label>Rôle</label>
                  <select value={form.role} onChange={set("role")} className={styles.selectField}>
                    <option value="agent">Agent</option>
                    <option value="admin">Administrateur</option>
                    <option value="employer">Employeur</option>
                  </select>
                </div>
              </div>
              <div className={styles.formActions}>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Annuler
                </Button>
                <Button type="submit" loading={creating} icon={<MdPersonAdd />}>
                  Créer le compte
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.loadingState}>
            {[...Array(5)].map((_, i) => (
              <div key={i} className={styles.skeletonRow}>
                <div className={styles.skeletonAvatar}></div>
                <div className={styles.skeletonLine}></div>
                <div className={styles.skeletonLine}></div>
                <div className={styles.skeletonLine}></div>
                <div className={styles.skeletonLine}></div>
                <div className={styles.skeletonButton}></div>
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>👥</div>
            <h3>Aucun utilisateur trouvé</h3>
            <p>Essayez de modifier vos filtres ou créez un nouvel utilisateur</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Rôle</th>
                  <th>Organisation</th>
                  <th>Statut</th>
                  <th>Créé le</th>
                  <th>Dernière connexion</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map(u => (
                  <tr key={u.id} className={u.id === me?.id ? styles.currentUserRow : ''}>
                    <td className={styles.userCell}>
                      <div className={styles.userAvatar}>
                        {u.full_name?.[0]?.toUpperCase()}
                      </div>
                      <div className={styles.userDetails}>
                        <span className={styles.userName}>{u.full_name}</span>
                        <span className={styles.userEmail}>{u.email}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`${styles.roleBadge} ${styles[getRoleBadgeClass(u)]}`}>
                        {getRoleIcon(u)}
                        {getRoleLabel(u)}
                      </span>
                    </td>
                    <td className={styles.orgCell}>
                      {u.organization || <span className={styles.emptyValue}>—</span>}
                    </td>
                    <td>
                      <span className={`${styles.statusBadge} ${u.is_active ? styles.statusActive : styles.statusInactive}`}>
                        {u.is_active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td className={styles.dateCell}>
                      <MdCalendarToday size={14} />
                      <span>{formatDate(u.created_at)}</span>
                    </td>
                    <td className={styles.dateCell}>
                      <MdLogin size={14} />
                      <span>{u.last_login ? formatDate(u.last_login) : "Jamais"}</span>
                    </td>
                    <td className={styles.actionsCell}>
                      {u.id !== me?.id ? (
                        <div className={styles.actionGroup}>
                          <button 
                            className={`${styles.actionIcon} ${styles.toggleBtn}`}
                            onClick={() => toggleActive(u)}
                            title={u.is_active ? "Désactiver" : "Activer"}
                          >
                            {u.is_active ? <MdBlock size={18} /> : <MdCheckCircle size={18} />}
                          </button>
                          {!u.is_superuser && (
                            <button 
                              className={`${styles.actionIcon} ${styles.deleteBtn}`}
                              onClick={() => deleteUser(u)}
                              title="Supprimer"
                            >
                              <MdDelete size={18} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className={styles.currentUserBadge}>Vous</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}