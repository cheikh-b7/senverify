// frontend/src/pages/LandingPage.jsx
import { Link, useNavigate } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import { useState, useRef, useCallback, useEffect } from "react"
import { useDropzone } from "react-dropzone"
import { useDocumentStore } from "../store/documentStore"
import { documentService } from "../services/document.service"
import toast, { Toaster } from "react-hot-toast"
import styles from "./LandingPage.module.css"
import { 
  MdVerified, MdArrowForward, MdCheckCircle, MdSpeed, MdSecurity, 
  MdAutoAwesome, MdBarChart, MdPeople, MdShield, MdCloudUpload, 
  MdHistory, MdAccountCircle, MdSupport, MdSchool, MdBusiness,
  MdGavel, MdAssignment, MdDescription, MdUpload, MdCheck,
  MdSearch, MdFileUpload, MdStar, MdTrendingUp, MdCamera,
  MdInsertDriveFile, MdClose, MdCheckCircleOutline, MdWarning,
  MdCancel, MdHourglassEmpty, MdShield as MdShieldIcon, MdLogin,
  MdPersonAdd, MdSave
} from "react-icons/md"

export function LandingPage() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useAuthStore()
  const { uploadDocument, uploading } = useDocumentStore()
  const [file, setFile] = useState(null)
  const [notes, setNotes] = useState("")
  const [error, setError] = useState(null)
  const [isUploading, setIsUploading] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const [result, setResult] = useState(null)
  const [polling, setPolling] = useState(false)
  const [savedDocumentId, setSavedDocumentId] = useState(null)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  
  const getDashboardLink = () => {
    if (!isAuthenticated) return "/login"
    if (user?.role === "client") return "/client"
    if (user?.role === "agent") return "/agent"
    return "/dashboard"
  }

  // Formater les dates
  const formatDate = (date) => {
    if (!date) return "-"
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    })
  }

  // Formater le score
  const formatScore = (score) => {
    if (score === null || score === undefined) return "-"
    return Math.round(score * 100) + "%"
  }

  // Formater le temps
  const formatMs = (ms) => {
    if (!ms) return "-"
    if (ms < 1000) return Math.round(ms) + " ms"
    return (ms / 1000).toFixed(1) + " s"
  }

  // Configuration des statuts
  const statusConfig = {
    valide: { icon: MdCheckCircle, color: "#10b981", bg: "#f0fdf4", label: "Document valide", border: "#bbf7d0" },
    invalide: { icon: MdCancel, color: "#ef4444", bg: "#fef2f2", label: "Document invalide", border: "#fecaca" },
    suspect: { icon: MdWarning, color: "#f59e0b", bg: "#fffbeb", label: "Anomalies détectées", border: "#fed7aa" },
    en_cours: { icon: MdHourglassEmpty, color: "#f59e0b", bg: "#fffbeb", label: "Analyse en cours", border: "#fed7aa" },
    en_attente: { icon: MdHourglassEmpty, color: "#94a3b8", bg: "#f8fafc", label: "En attente", border: "#e2e8f0" },
    erreur: { icon: MdCancel, color: "#ef4444", bg: "#fef2f2", label: "Erreur de traitement", border: "#fecaca" }
  }

  const getStatusConfig = (status) => {
    return statusConfig[status] || statusConfig.en_attente
  }

  // Zone de dépôt
  const onDrop = useCallback((accepted, rejected) => {
    setError(null)
    setResult(null)
    setSavedDocumentId(null)
    if (rejected.length > 0) {
      setError("Format ou taille invalide. Maximum 10 Mo, formats: JPG, PNG, PDF")
      return
    }
    if (accepted[0]) {
      setFile(accepted[0])
      setShowCamera(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: 10 * 1024 * 1024,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".webp"],
      "application/pdf": [".pdf"]
    }
  })

  // Upload et vérification (fonctionne même sans connexion)
  const handleUpload = async () => {
    if (!file) return
    
    setIsUploading(true)
    setResult(null)
    setSavedDocumentId(null)
    const toastId = toast.loading("Envoi du document...")
    
    try {
      const doc = await uploadDocument(file, notes)
      toast.success("Document soumis avec succès !", { id: toastId })
      setResult(doc)
      setSavedDocumentId(doc.id)
      
      // Démarrer le polling pour suivre la progression
      if (doc?.id) {
        setPolling(true)
        let attempts = 0
        const interval = setInterval(async () => {
          attempts++
          try {
            const updated = await documentService.get(doc.id)
            setResult(updated)
            if (!["en_attente", "en_cours"].includes(updated.status) || attempts > 20) {
              clearInterval(interval)
              setPolling(false)
              if (updated.status === "valide") {
                toast.success("Vérification terminée ! Document valide")
              } else if (updated.status === "invalide") {
                toast.error("Document invalide")
              } else if (updated.status === "suspect") {
                toast("Anomalies détectées", { icon: "⚠️" })
              }
            }
          } catch (err) {
            clearInterval(interval)
            setPolling(false)
          }
        }, 2000)
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur lors de l'envoi", { id: toastId })
    } finally {
      setIsUploading(false)
      setFile(null)
      setNotes("")
    }
  }

  // Sauvegarder le document dans le compte (après connexion)
  const saveToAccount = () => {
    if (savedDocumentId) {
      navigate("/login", { state: { from: "/", documentId: savedDocumentId, saveDocument: true } })
    } else {
      navigate("/login", { state: { from: "/" } })
    }
  }

  // Scanner via caméra
  const startCamera = async () => {
    setShowCamera(true)
    setFile(null)
    setResult(null)
    setSavedDocumentId(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" } 
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
    } catch (err) {
      console.error("Erreur d'accès à la caméra:", err)
      toast.error("Impossible d'accéder à la caméra. Vérifiez les permissions.")
      setShowCamera(false)
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setShowCamera(false)
  }

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d')
      canvasRef.current.width = videoRef.current.videoWidth
      canvasRef.current.height = videoRef.current.videoHeight
      context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height)
      
      canvasRef.current.toBlob(async (blob) => {
        const photoFile = new File([blob], "photo.jpg", { type: "image/jpeg" })
        setFile(photoFile)
        stopCamera()
        
        setIsUploading(true)
        const toastId = toast.loading("Analyse de la photo...")
        
        try {
          const doc = await uploadDocument(photoFile, notes)
          toast.success("Photo analysée avec succès !", { id: toastId })
          setResult(doc)
          setSavedDocumentId(doc.id)
          
          if (doc?.id) {
            setPolling(true)
            let attempts = 0
            const interval = setInterval(async () => {
              attempts++
              try {
                const updated = await documentService.get(doc.id)
                setResult(updated)
                if (!["en_attente", "en_cours"].includes(updated.status) || attempts > 20) {
                  clearInterval(interval)
                  setPolling(false)
                }
              } catch {
                clearInterval(interval)
                setPolling(false)
              }
            }, 2000)
          }
        } catch (err) {
          toast.error(err.response?.data?.detail || "Erreur lors de l'analyse", { id: toastId })
        } finally {
          setIsUploading(false)
          setFile(null)
        }
      }, 'image/jpeg', 0.8)
    }
  }

  // Réinitialiser
  const resetVerification = () => {
    setResult(null)
    setFile(null)
    setError(null)
    setPolling(false)
    setSavedDocumentId(null)
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      
      {/* Navigation */}
      <nav className={styles.nav}>
        <div className={styles.navContainer}>
          <div className={styles.logo}>
            <MdVerified size={28} />
            <span>SenVerify</span>
          </div>
          <div className={styles.navLinks}>
            <a href="#features">Fonctionnalités</a>
            <a href="#documents">Documents</a>
            <a href="#tarifs">Tarifs</a>
            <a href="#contact">Contact</a>
          </div>
          <div className={styles.navActions}>
            {!isAuthenticated ? (
              <>
                <Link to="/login" className={styles.btnOutline}>Se connecter</Link>
                <Link to="/register" className={styles.btnPrimary}>S'inscrire</Link>
              </>
            ) : (
              <Link to={getDashboardLink()} className={styles.btnPrimary}>Mon espace</Link>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section avec zone de dépôt et résultats */}
      <section className={styles.hero}>
        <div className={styles.heroContainer}>
          <div className={styles.heroLeft}>
            <h1 className={styles.heroTitle}>
              Vérifiez vos documents<br />
              en toute sécurité
            </h1>
            <p className={styles.heroDesc}>
              La plateforme de vérification documentaire la plus fiable du Sénégal.
              CNI, Passeport, NINA, factures et plus encore.
            </p>
            <div className={styles.heroStats}>
              <div className={styles.stat}>
                <span className={styles.statNumber}>50K+</span>
                <span className={styles.statLabel}>Documents vérifiés</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statNumber}>99%</span>
                <span className={styles.statLabel}>Précision</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statNumber}>30s</span>
                <span className={styles.statLabel}>Temps moyen</span>
              </div>
            </div>
          </div>
          
          <div className={styles.heroRight}>
            {!showCamera ? (
              <div className={styles.uploadCard}>
                {!result ? (
                  <>
                    <div className={styles.uploadOptions}>
                      <button 
                        className={`${styles.uploadOption} ${styles.importBtn}`}
                        onClick={() => document.getElementById('fileInput').click()}
                      >
                        <MdInsertDriveFile size={24} />
                        <span>Importer un fichier</span>
                      </button>
                      <button 
                        className={`${styles.uploadOption} ${styles.scanBtn}`}
                        onClick={startCamera}
                      >
                        <MdCamera size={24} />
                        <span>Scanner un document</span>
                      </button>
                    </div>
                    
                    <input 
                      id="fileInput"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          setFile(e.target.files[0])
                          setResult(null)
                          setSavedDocumentId(null)
                        }
                      }}
                    />
                    
                    {!file && (
                      <div 
                        {...getRootProps()} 
                        className={`${styles.dropzone} ${isDragActive ? styles.dragActive : ''}`}
                      >
                        <input {...getInputProps()} />
                        <div className={styles.dropzoneContent}>
                          <div className={styles.dropzoneIcon}>
                            <MdCloudUpload size={48} />
                          </div>
                          <p>Glissez-déposez votre document ici</p>
                          <span>ou cliquez pour parcourir</span>
                          <div className={styles.fileTypes}>
                            <span>PDF</span>
                            <span>JPG</span>
                            <span>PNG</span>
                            <span>WebP</span>
                          </div>
                          <small>Maximum 10 Mo</small>
                        </div>
                      </div>
                    )}
                    
                    {file && (
                      <div className={styles.filePreview}>
                        <div className={styles.fileIcon}>
                          <MdInsertDriveFile size={32} />
                        </div>
                        <div className={styles.fileInfo}>
                          <span className={styles.fileName}>{file.name}</span>
                          <span className={styles.fileSize}>
                            {(file.size / 1024 / 1024).toFixed(2)} Mo
                          </span>
                        </div>
                        <button 
                          className={styles.removeFile}
                          onClick={() => setFile(null)}
                        >
                          <MdClose size={20} />
                        </button>
                      </div>
                    )}
                    
                    {error && <p className={styles.errorMsg}>{error}</p>}
                    
                    {file && (
                      <>
                        <textarea 
                          className={styles.notesInput}
                          placeholder="Notes optionnelles..."
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          rows={2}
                        />
                        <button 
                          className={styles.verifyBtn}
                          onClick={handleUpload}
                          disabled={isUploading}
                        >
                          {isUploading ? "Vérification en cours..." : "Vérifier le document"}
                          <MdArrowForward size={18} />
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  // Résultat de vérification
                  <div className={styles.resultCard}>
                    <div className={styles.resultHeader}>
                      <div 
                        className={styles.resultIcon}
                        style={{ 
                          background: getStatusConfig(result.status).bg,
                          color: getStatusConfig(result.status).color
                        }}
                      >
                        {(() => {
                          const Icon = getStatusConfig(result.status).icon
                          return <Icon size={32} />
                        })()}
                      </div>
                      <div className={styles.resultInfo}>
                        <h3>{getStatusConfig(result.status).label}</h3>
                        <p>{result.original_filename}</p>
                      </div>
                    </div>

                    {polling && (
                      <div className={styles.pollingBar}>
                        <div className={styles.pollingDot}></div>
                        <span>Analyse en cours...</span>
                      </div>
                    )}

                    <div className={styles.resultMetrics}>
                      <div className={styles.metric}>
                        <span className={styles.metricLabel}>Score</span>
                        <span className={styles.metricValue}>{formatScore(result.verification_score)}</span>
                      </div>
                      <div className={styles.metric}>
                        <span className={styles.metricLabel}>Délai</span>
                        <span className={styles.metricValue}>{formatMs(result.processing_time_ms)}</span>
                      </div>
                      <div className={styles.metric}>
                        <span className={styles.metricLabel}>Confiance IA</span>
                        <span className={styles.metricValue}>{formatScore(result.classification_confidence)}</span>
                      </div>
                    </div>

                    {result.extracted_data && Object.keys(result.extracted_data).length > 0 && (
                      <div className={styles.resultSection}>
                        <h4>Données extraites</h4>
                        <div className={styles.dataGrid}>
                          {Object.entries(result.extracted_data).slice(0, 4).map(([key, value]) => (
                            <div key={key} className={styles.dataItem}>
                              <span className={styles.dataKey}>{key.replace(/_/g, " ")}</span>
                              <span className={styles.dataVal}>{String(value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {result.anomalies?.length > 0 && (
                      <div className={styles.resultSection}>
                        <h4 className={styles.anomalyTitle}>Anomalies détectées</h4>
                        <ul className={styles.anomalyList}>
                          {result.anomalies.slice(0, 3).map((anomaly, idx) => (
                            <li key={idx}>{anomaly}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className={styles.resultFooter}>
                      <button onClick={resetVerification} className={styles.newVerifBtn}>
                        <MdCloudUpload size={16} />
                        Nouvelle vérification
                      </button>
                      
                      {!isAuthenticated && savedDocumentId && (
                        <button onClick={saveToAccount} className={styles.saveBtn}>
                          <MdSave size={16} />
                          Sauvegarder ce résultat
                        </button>
                      )}
                      
                      {isAuthenticated && (
                        <Link to="/history" className={styles.historyLink}>
                          <MdHistory size={16} />
                          Voir l'historique
                        </Link>
                      )}
                    </div>

                    {!isAuthenticated && (
                      <div className={styles.loginPrompt}>
                        <p>✨ Créez un compte gratuit pour sauvegarder vos vérifications et accéder à votre historique</p>
                        <div className={styles.loginPromptActions}>
                          <Link to="/register" className={styles.promptRegister}>
                            <MdPersonAdd size={16} />
                            Créer un compte
                          </Link>
                          <Link to="/login" className={styles.promptLogin}>
                            <MdLogin size={16} />
                            Se connecter
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className={styles.cameraCard}>
                <div className={styles.cameraHeader}>
                  <h3>Scanner un document</h3>
                  <button onClick={stopCamera} className={styles.closeCamera}>
                    <MdClose size={24} />
                  </button>
                </div>
                <div className={styles.cameraView}>
                  <video ref={videoRef} autoPlay playsInline className={styles.video} />
                  <canvas ref={canvasRef} style={{ display: 'none' }} />
                </div>
                <div className={styles.cameraActions}>
                  <button onClick={stopCamera} className={styles.cancelBtn}>
                    Annuler
                  </button>
                  <button onClick={capturePhoto} className={styles.captureBtn}>
                    <MdCamera size={24} />
                    Prendre la photo
                  </button>
                </div>
                <p className={styles.cameraHint}>
                  Placez le document bien éclairé et centré dans le cadre
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Le reste de la page (Trusted, Features, Documents, CTA, Footer) reste identique */}
      <section className={styles.trusted}>
        <div className={styles.container}>
          <p className={styles.trustedTitle}>Ils nous font confiance</p>
          <div className={styles.trustedLogos}>
            {["Banques", "Assurances", "Administrations", "Télécoms", "Notaires"].map(logo => (
              <div key={logo} className={styles.logoItem}>{logo}</div>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.features} id="features">
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2>Pourquoi choisir SenVerify ?</h2>
            <p>Une solution complète pour vos besoins de vérification documentaire</p>
          </div>
          <div className={styles.featuresGrid}>
            <div className={styles.feature}>
              <div className={styles.featureIcon}><MdSpeed size={32} /></div>
              <h3>Ultra rapide</h3>
              <p>Résultats en moins de 30 secondes</p>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}><MdSecurity size={32} /></div>
              <h3>Sécurisé</h3>
              <p>Chiffrement SHA-256</p>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}><MdAutoAwesome size={32} /></div>
              <h3>IA puissante</h3>
              <p>Précision de 99%</p>
            </div>
            <div className={styles.feature}>
              <div className={styles.featureIcon}><MdHistory size={32} /></div>
              <h3>Historique</h3>
              <p>Toutes vos vérifications</p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.documents} id="documents">
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <h2>Documents supportés</h2>
            <p>Tous les documents officiels sénégalais</p>
          </div>
          <div className={styles.docGrid}>
            {[
              { name: "CNI", icon: "🪪", count: "Carte Nationale" },
              { name: "Passeport", icon: "📘", count: "Biométrique" },
              { name: "NINA", icon: "🔢", count: "Identification" },
              { name: "SENELEC", icon: "⚡", count: "Facture électricité" },
              { name: "SONES", icon: "💧", count: "Facture eau" },
              { name: "Attestation", icon: "📄", count: "Diverses" }
            ].map(doc => (
              <div key={doc.name} className={styles.docItem}>
                <span className={styles.docIcon}>{doc.icon}</span>
                <div>
                  <strong>{doc.name}</strong>
                  <p>{doc.count}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.container}>
          <div className={styles.ctaCard}>
            <h2>Prêt à vérifier vos documents ?</h2>
            <p>Rejoignez plus de 500 organisations qui nous font confiance</p>
            {!isAuthenticated ? (
              <Link to="/register" className={styles.btnPrimaryLarge}>Créer un compte gratuit</Link>
            ) : (
              <Link to={getDashboardLink()} className={styles.btnPrimaryLarge}>Accéder à mon espace</Link>
            )}
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerContent}>
            <div className={styles.footerLogo}>
              <MdVerified size={24} />
              <span>SenVerify</span>
              <p>© 2025 Tous droits réservés</p>
            </div>
            <div className={styles.footerLinks}>
              <div>
                <h4>Produit</h4>
                <a href="#features">Fonctionnalités</a>
                <a href="#documents">Documents</a>
                <a href="#tarifs">Tarifs</a>
              </div>
              <div>
                <h4>Support</h4>
                <a href="/faq">FAQ</a>
                <a href="/contact">Contact</a>
                <a href="/help">Aide</a>
              </div>
              <div>
                <h4>Légal</h4>
                <a href="/mentions">Mentions légales</a>
                <a href="/confidentialite">Confidentialité</a>
                <a href="/cgv">CGV</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}