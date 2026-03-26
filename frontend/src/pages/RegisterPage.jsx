// frontend/src/pages/RegisterPage.jsx
import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import { Button } from "../components/ui/Button"
import toast, { Toaster } from "react-hot-toast"
import { MdVerified, MdEmail, MdLock, MdArrowBack, MdVisibility, MdVisibilityOff, MdPerson, MdBusiness, MdPersonAdd } from "react-icons/md"
import styles from "./RegisterPage.module.css"

export function RegisterPage() {
  const { register } = useAuthStore()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    email: "",
    full_name: "",
    password: "",
    organization: ""
  })

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register({ ...formData, role: "client" })
      toast.success("Compte créé avec succès ! Connectez-vous.")
      navigate("/login")
    } catch (error) {
      toast.error(error.response?.data?.detail || "Erreur lors de l'inscription")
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
              Créez votre compte<br />
              et commencez à<br />
              <span className={styles.gradient}>vérifier vos documents</span>
            </h1>
            <p className={styles.description}>
              Rejoignez plus de 5000 utilisateurs qui nous font confiance
              pour la vérification de leurs documents administratifs.
            </p>
          </div>
          
          <div className={styles.benefits}>
            <div className={styles.benefitItem}>
              <div className={styles.benefitIcon}>✓</div>
              <div>
                <strong>Vérifications illimitées</strong>
                <p>Analysez autant de documents que vous voulez</p>
              </div>
            </div>
            <div className={styles.benefitItem}>
              <div className={styles.benefitIcon}>📊</div>
              <div>
                <strong>Historique complet</strong>
                <p>Accédez à toutes vos vérifications passées</p>
              </div>
            </div>
            <div className={styles.benefitItem}>
              <div className={styles.benefitIcon}>🔒</div>
              <div>
                <strong>Sécurité garantie</strong>
                <p>Vos données sont chiffrées et protégées</p>
              </div>
            </div>
            <div className={styles.benefitItem}>
              <div className={styles.benefitIcon}>🚀</div>
              <div>
                <strong>Support prioritaire</strong>
                <p>Assistance réactive en cas de besoin</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className={styles.rightPanel}>
          <div className={styles.formCard}>
            <div className={styles.formHeader}>
              <h2>Inscription</h2>
              <p>Créez votre compte gratuitement</p>
            </div>
            
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.inputGroup}>
                <label>Nom complet</label>
                <div className={styles.inputWrapper}>
                  <MdPerson className={styles.inputIcon} size={18} />
                  <input
                    type="text"
                    name="full_name"
                    placeholder="Moussa NIANG"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
              
              <div className={styles.inputGroup}>
                <label>Email</label>
                <div className={styles.inputWrapper}>
                  <MdEmail className={styles.inputIcon} size={18} />
                  <input
                    type="email"
                    name="email"
                    placeholder="vous@exemple.sn"
                    value={formData.email}
                    onChange={handleChange}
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
                    name="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleChange}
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
              
              <div className={styles.inputGroup}>
                <label>Organisation (optionnel)</label>
                <div className={styles.inputWrapper}>
                  <MdBusiness className={styles.inputIcon} size={18} />
                  <input
                    type="text"
                    name="organization"
                    placeholder="Entreprise / Structure"
                    value={formData.organization}
                    onChange={handleChange}
                  />
                </div>
              </div>
              
              <div className={styles.infoBox}>
                <div className={styles.infoIcon}>👤</div>
                <div className={styles.infoText}>
                  Votre compte sera créé avec le rôle <strong>Client</strong>
                </div>
              </div>
              
              <Button
                type="submit"
                loading={loading}
                fullWidth
                size="lg"
                icon={<MdPersonAdd size={18} />}
              >
                Créer mon compte
              </Button>
            </form>
            
            <div className={styles.loginPrompt}>
              <p>Déjà un compte ?</p>
              <Link to="/login" className={styles.loginLink}>
                Se connecter
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}