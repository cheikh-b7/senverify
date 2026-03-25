import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import { Button } from "../components/ui/Button"
import toast, { Toaster } from "react-hot-toast"
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdVerified, MdArrowBack } from "react-icons/md"
import styles from "./LoginPage.module.css"

export function LoginPage() {
  const { login } = useAuthStore()
  const navigate = useNavigate()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success("Connexion reussie !")
      if (user?.is_superuser || user?.role === "admin") navigate("/dashboard")
      else if (user?.role === "agent") navigate("/agent")
      else navigate("/client")
    } catch (err) {
      toast.error(err.response?.data?.detail || "Email ou mot de passe incorrect")
    } finally { setLoading(false) }
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      <div className={styles.left}>
        <div className={styles.leftContent}>
          <Link to="/" className={styles.backBtn}>
            <MdArrowBack size={16} /><span>Retour a l accueil</span>
          </Link>
          <div className={styles.brand}>
            <div className={styles.brandIcon}><MdVerified size={28} /></div>
            <span className={styles.brandName}>SenVerify</span>
          </div>
          <h1 className={styles.heroTitle}>Verification intelligente<br /><span className={styles.heroAccent}>des documents</span><br />senegalais</h1>
          <p className={styles.heroDesc}>CNI, Passeport, NINA, SENELEC, SONES — Analysez vos documents en moins de 30 secondes.</p>
          <div className={styles.features}>
            {[{icon:"SV",label:"IA de pointe",desc:"OCR + Classification"},{icon:"SHA",label:"Securise",desc:"Chiffrement SHA-256"},{icon:"30s",label:"Ultra rapide",desc:"Moins de 30 secondes"}].map(f => (
              <div key={f.label} className={styles.feature}>
                <div className={styles.featureIcon}>{f.icon}</div>
                <div><strong>{f.label}</strong><p>{f.desc}</p></div>
              </div>
            ))}
          </div>
          <div className={styles.rolesInfo}>
            <p>Connexion disponible pour :</p>
            <div className={styles.roleChips}>
              <span>👑 Admin</span><span>🔍 Agent</span><span>👤 Client</span>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.right}>
        <div className={styles.formCard}>
          <div className={styles.formHeader}><h2>Connexion</h2><p>Acces a votre espace</p></div>
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <div className={styles.inputWrap}>
                <MdEmail className={styles.inputIcon} size={18} />
                <input type="email" placeholder="vous@exemple.sn" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Mot de passe</label>
              <div className={styles.inputWrap}>
                <MdLock className={styles.inputIcon} size={18} />
                <input type={showPwd?"text":"password"} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required style={{paddingRight:"44px"}} />
                <button type="button" className={styles.eyeBtn} onClick={() => setShowPwd(!showPwd)}>
                  {showPwd ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                </button>
              </div>
            </div>
            <Button type="submit" loading={loading} fullWidth size="lg">Se connecter</Button>
          </form>
          <p className={styles.switchLink}>Pas de compte client ? <Link to="/register">S inscrire</Link></p>
        </div>
      </div>
    </div>
  )
}