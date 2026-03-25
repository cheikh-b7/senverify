import { useEffect, useState } from "react"
import { useAuthStore } from "../store/authStore"
import api from "../services/api"
import { Button } from "../components/ui/Button"
import { formatDate } from "../utils/formatters"
import { ROLES } from "../utils/constants"
import toast, { Toaster } from "react-hot-toast"
import { MdAdminPanelSettings, MdDelete, MdPersonAdd } from "react-icons/md"
import styles from "./AdminPage.module.css"

export function AdminPage() {
  const { user: me } = useAuthStore()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({email:"",full_name:"",password:"",role:"agent",organization:""})
  const [creating, setCreating] = useState(false)
  const set = (k) => (e) => setForm(f => ({...f,[k]:e.target.value}))

  const fetchUsers = async () => {
    setLoading(true)
    try { const {data} = await api.get("/admin/users"); setUsers(data) }
    catch { toast.error("Erreur chargement") }
    finally { setLoading(false) }
  }

  const createUser = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      await api.post("/api/v1/auth/register", form)
      toast.success("Utilisateur cree avec succes")
      setShowForm(false)
      setForm({email:"",full_name:"",password:"",role:"agent",organization:""})
      fetchUsers()
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur creation")
    } finally { setCreating(false) }
  }

  const toggleActive = async (u) => {
    try {
      await api.patch("/admin/users/" + u.id, { is_active: !u.is_active })
      toast.success(u.is_active ? "Desactive" : "Active")
      fetchUsers()
    } catch { toast.error("Erreur") }
  }

  const deleteUser = async (u) => {
    if (!confirm("Supprimer " + u.full_name + " ?")) return
    try { await api.delete("/admin/users/" + u.id); toast.success("Supprime"); fetchUsers() }
    catch { toast.error("Erreur") }
  }

  useEffect(() => { fetchUsers() }, [])

  const admins  = users.filter(u => u.role === "admin" || u.is_superuser)
  const agents  = users.filter(u => u.role === "agent")
  const clients = users.filter(u => u.role === "client")

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />

      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <div className={styles.titleIcon}><MdAdminPanelSettings size={22} /></div>
          <div><h1>Administration</h1><p>{users.length} utilisateur{users.length !== 1 ? "s" : ""} enregistre{users.length !== 1 ? "s" : ""}</p></div>
        </div>
        <Button icon={<MdPersonAdd />} onClick={() => setShowForm(!showForm)}>
          {showForm ? "Annuler" : "Creer un agent"}
        </Button>
      </div>

      {showForm && (
        <div className={styles.createForm}>
          <h3>Creer un nouveau compte agent</h3>
          <form onSubmit={createUser} className={styles.formGrid}>
            <div className={styles.formField}>
              <label>Nom complet</label>
              <input type="text" placeholder="Mamadou WADE" value={form.full_name} onChange={set("full_name")} required />
            </div>
            <div className={styles.formField}>
              <label>Email</label>
              <input type="email" placeholder="agent@senverify.sn" value={form.email} onChange={set("email")} required />
            </div>
            <div className={styles.formField}>
              <label>Mot de passe</label>
              <input type="password" placeholder="••••••••" value={form.password} onChange={set("password")} required />
            </div>
            <div className={styles.formField}>
              <label>Organisation</label>
              <input type="text" placeholder="Banque / Ministere" value={form.organization} onChange={set("organization")} />
            </div>
            <div className={styles.formField}>
              <label>Role</label>
              <select value={form.role} onChange={set("role")}>
                <option value="agent">Agent</option>
                <option value="admin">Administrateur</option>
                <option value="employer">Employeur</option>
              </select>
            </div>
            <div className={styles.formActions}>
              <Button type="submit" loading={creating} icon={<MdPersonAdd />}>Creer le compte</Button>
            </div>
          </form>
        </div>
      )}

      <div className={styles.roleStats}>
        {[
          {label:"Admins",  count:admins.length,  color:"red"},
          {label:"Agents",  count:agents.length,  color:"green"},
          {label:"Clients", count:clients.length, color:"gold"},
          {label:"Actifs",  count:users.filter(u=>u.is_active).length, color:"gray"},
        ].map(s => (
          <div key={s.label} className={styles.roleStat + " " + styles["rs_"+s.color]}>
            <span className={styles.roleCount}>{s.count}</span>
            <span className={styles.roleLabel}>{s.label}</span>
          </div>
        ))}
      </div>

      <div className={styles.tableCard}>
        {loading ? (
          <div className={styles.loadingList}>{[...Array(4)].map((_,i) => <div key={i} className={"skeleton "+styles.skRow} />)}</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr><th>Utilisateur</th><th>Role</th><th>Organisation</th><th>Statut</th><th>Cree le</th><th>Derniere connexion</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>{u.full_name?.[0]?.toUpperCase()}</div>
                      <div>
                        <span className={styles.userName}>{u.full_name}</span>
                        <span className={styles.userEmail}>{u.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={"badge " + (u.is_superuser ? "badge-red" : u.role === "agent" ? "badge-green" : u.role === "client" ? "badge-gold" : "badge-gray")}>
                      {u.is_superuser ? "Super Admin" : u.role === "admin" ? "Admin" : u.role === "agent" ? "Agent" : u.role === "client" ? "Client" : u.role}
                    </span>
                  </td>
                  <td className={styles.muted}>{u.organization || "-"}</td>
                  <td><span className={"badge " + (u.is_active ? "badge-green" : "badge-gray")}>{u.is_active ? "Actif" : "Inactif"}</span></td>
                  <td className={styles.muted}>{formatDate(u.created_at)}</td>
                  <td className={styles.muted}>{u.last_login ? formatDate(u.last_login) : "Jamais"}</td>
                  <td>
                    {u.id !== me?.id ? (
                      <div className={styles.actions}>
                        <Button size="sm" variant={u.is_active ? "outline" : "secondary"} onClick={() => toggleActive(u)}>
                          {u.is_active ? "Desactiver" : "Activer"}
                        </Button>
                        {!u.is_superuser && <button className={styles.deleteBtn} onClick={() => deleteUser(u)}><MdDelete size={16} /></button>}
                      </div>
                    ) : <span className={styles.youLabel}>Vous</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}