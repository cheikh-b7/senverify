// frontend/src/pages/LoginPage.jsx
import { useState } from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import { Button } from "../components/ui/Button"
import toast, { Toaster } from "react-hot-toast"
import { MdVerified, MdEmail, MdLock, MdArrowBack, MdVisibility, MdVisibilityOff, MdLogin } from "react-icons/md"
import styles from "./LoginPage.module.css"

export function LoginPage() {
  const { login } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  
  const from = location.state?.from || "/"
  const documentId = location.state?.documentId
  const saveDocument = location.state?.saveDocument

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success("Connexion réussie !")
      
      // Si on vient d'une vérification avec document à sauvegarder
      if (saveDocument && documentId) {
        navigate("/", { state: { documentToSave: documentId } })
      } else {
        // Redirection selon le rôle
        if (user?.is_superuser || user?.role === "admin") {
          navigate("/dashboard")
        } else if (user?.role === "agent") {
          navigate("/agent")
        } else {
          navigate(from === "/" ? "/client" : from)
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || "Email ou mot de passe incorrect")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      
      <div className={styles.container}>
        <div className={styles.leftPanel}>
          <Link to="/" className={styles.backLink}>
            <MdArrowBack size={18} />
            Retour à l'accueil
          </Link>
          
          <div className={styles.brand}>
            <div className={styles.logo}>
              <MdVerified size={32} />
              <span>SenVerify</span>
            </div>
            <h1 className={styles.title}>
              Bienvenue sur la<br />
              plateforme de vérification<br />
              <span className={styles.gradient}>documentaire</span>
            </h1>
            <p className={styles.description}>
              Accédez à votre espace pour vérifier vos documents, 
              consulter votre historique et gérer vos vérifications.
            </p>
          </div>
          
          <div className={styles.features}>
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>✓</div>
              <div>
                <strong>Vérification instantanée</strong>
                <p>Résultats en moins de 30 secondes</p>
              </div>
            </div>
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>🔒</div>
              <div>
                <strong>Sécurité maximale</strong>
                <p>Chiffrement SHA-256 de vos données</p>
              </div>
            </div>
            <div className={styles.featureItem}>
              <div className={styles.featureIcon}>📊</div>
              <div>
                <strong>Historique complet</strong>
                <p>Accès à toutes vos vérifications</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className={styles.rightPanel}>
          <div className={styles.formCard}>
            <div className={styles.formHeader}>
              <h2>Connexion</h2>
              <p>Accédez à votre espace personnel</p>
            </div>
            
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.inputGroup}>
                <label>Email</label>
                <div className={styles.inputWrapper}>
                  <MdEmail className={styles.inputIcon} size={18} />
                  <input
                    type="email"
                    placeholder="vous@exemple.sn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>
              
              <div className={styles.inputGroup}>
                <label>Mot de passe</label>
                <div className={styles.inputWrapper}>
                  <MdLock className={styles.inputIcon} size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className={styles.eyeBtn}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
                  </button>
                </div>
              </div>
              
              <div className={styles.forgotLink}>
                <Link to="/forgot-password">Mot de passe oublié ?</Link>
              </div>
              
              <Button
                type="submit"
                loading={loading}
                fullWidth
                size="lg"
                icon={<MdLogin size={18} />}
              >
                Se connecter
              </Button>
            </form>
            
            <div className={styles.registerPrompt}>
              <p>Pas encore de compte ?</p>
              <Link to="/register" className={styles.registerLink}>
                Créer un compte gratuitement
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}