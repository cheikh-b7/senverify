import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import { Button } from "../components/ui/Button"
import toast, { Toaster } from "react-hot-toast"
import { MdVerified, MdArrowBack } from "react-icons/md"
import styles from "./LoginPage.module.css"
import styles2 from "./RegisterPage.module.css"

export function RegisterPage() {
  const { register } = useAuthStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({email:"",full_name:"",password:"",organization:""})
  const set = (k) => (e) => setForm((f) => ({...f,[k]:e.target.value}))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register({ ...form, role: "client" })
      toast.success("Compte cree ! Connectez-vous.")
      navigate("/login")
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur inscription")
    } finally { setLoading(false) }
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      <div className={styles.left}>
        <div className={styles.leftContent}>
          <Link to="/" className={styles.backBtn}>
            <MdArrowBack size={16} />
            <span>Retour a l accueil</span>
          </Link>
          <div className={styles.brand}>
            <div className={styles.brandIcon}><MdVerified size={28} /></div>
            <span className={styles.brandName}>SenVerify</span>
          </div>
          <h1 className={styles.heroTitle}>Creez votre compte<br /><span className={styles.heroAccent}>client</span><br />gratuitement</h1>
          <p className={styles.heroDesc}>Soumettez et verifiez vos documents administratifs en quelques secondes.</p>
          <div className={styles2.infoBox}>
            <div className={styles2.infoItem}>
              <span>👤</span>
              <div>
                <strong>Compte Client</strong>
                <p>Soumettez vos documents et consultez vos resultats</p>
              </div>
            </div>
            <div className={styles2.infoItem}>
              <span>🔒</span>
              <div>
                <strong>Compte Agent</strong>
                <p>Cree par l administrateur uniquement</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.right}>
        <div className={styles.formCard}>
          <div className={styles.formHeader}>
            <h2>Inscription Client</h2>
            <p>Acces gratuit et immediat</p>
          </div>
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label}>Nom complet</label>
              <input type="text" placeholder="Moussa NIANG" value={form.full_name} onChange={set("full_name")} required />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input type="email" placeholder="vous@exemple.sn" value={form.email} onChange={set("email")} required />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Mot de passe</label>
              <input type="password" placeholder="••••••••" value={form.password} onChange={set("password")} required />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Organisation (optionnel)</label>
              <input type="text" placeholder="Entreprise / Structure" value={form.organization} onChange={set("organization")} />
            </div>
            <div className={styles2.roleBadge}>
              <span>👤</span> Votre compte sera cree avec le role <strong>Client</strong>
            </div>
            <Button type="submit" loading={loading} fullWidth size="lg">Creer mon compte</Button>
          </form>
          <p className={styles.switchLink}>Deja un compte ? <Link to="/login">Se connecter</Link></p>
        </div>
      </div>
    </div>
  )
}