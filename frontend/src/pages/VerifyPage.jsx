import { useState, useCallback, useRef } from "react"
import { useDocumentStore } from "../store/documentStore"
import { documentService } from "../services/document.service"
import { Button } from "../components/ui/Button"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { formatDate, formatScore, formatMs, formatSize } from "../utils/formatters"
import { useDropzone } from "react-dropzone"
import toast, { Toaster } from "react-hot-toast"
import { MAX_FILE_SIZE } from "../utils/constants"
import { 
  MdCloudUpload, MdInsertDriveFile, MdClose, MdCheckCircle, 
  MdCancel, MdWarning, MdHourglassEmpty, MdShield, MdFileDownload,
  MdVerified, MdDescription, MdTimer, MdScore, MdCalendarToday,
  MdContentCopy, MdCamera, MdFlipCameraAndroid, MdPhotoCamera,
  MdStop, MdArrowBack, MdOutlineSecurity, MdOutlineSpeed,
  MdOutlineAnalytics, MdOutlineCheckCircle, MdOutlineErrorOutline
} from "react-icons/md"
import styles from "./VerifyPage.module.css"
import clsx from "clsx"

function UploadZone({ onUpload, uploading }) {
  const [file, setFile] = useState(null)
  const [notes, setNotes] = useState("")
  const [error, setError] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [facingMode, setFacingMode] = useState("environment")
  
  const onDrop = useCallback((accepted, rejected) => {
    setError(null)
    if (rejected.length > 0) {
      setError("Format ou taille invalide. Maximum 10 Mo, formats acceptés : JPG, PNG, PDF")
      return
    }
    if (accepted[0]) setFile(accepted[0])
  }, [])
  
  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: MAX_FILE_SIZE,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".webp"],
      "application/pdf": [".pdf"]
    },
    onDragEnter: () => setIsDragging(true),
    onDragLeave: () => setIsDragging(false)
  })
  
  const handleSubmit = async () => {
    if (!file) return
    await onUpload(file, notes)
    setFile(null)
    setNotes("")
  }
  
  const startCamera = async () => {
    setShowCamera(true)
    setFile(null)
    setError(null)
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: { exact: facingMode } } 
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
    } catch (err) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }
      } catch (error) {
        toast.error("Impossible d'accéder à la caméra. Vérifiez les permissions.")
        setShowCamera(false)
      }
    }
  }
  
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setShowCamera(false)
  }
  
  const switchCamera = () => {
    const newMode = facingMode === "environment" ? "user" : "environment"
    setFacingMode(newMode)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      setTimeout(() => startCamera(), 100)
    }
  }
  
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d')
      canvasRef.current.width = videoRef.current.videoWidth
      canvasRef.current.height = videoRef.current.videoHeight
      context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height)
      
      canvasRef.current.toBlob(async (blob) => {
        const photoFile = new File([blob], `scan_${Date.now()}.jpg`, { type: "image/jpeg" })
        setFile(photoFile)
        stopCamera()
        toast.success("Photo prise avec succès !")
      }, 'image/jpeg', 0.95)
    }
  }
  
  return (
    <div className={styles.uploadSection}>
      {!showCamera ? (
        <>
          <div className={styles.methodSelector}>
            <button 
              className={clsx(styles.methodBtn, styles.methodFile)}
              onClick={() => document.getElementById('cameraFileInput').click()}
            >
              <MdInsertDriveFile size={22} />
              <span>Importer un fichier</span>
            </button>
            <button 
              className={clsx(styles.methodBtn, styles.methodCamera)}
              onClick={startCamera}
            >
              <MdCamera size={22} />
              <span>Scanner avec caméra</span>
            </button>
          </div>
          
          <input 
            id="cameraFileInput"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            style={{ display: 'none' }}
            onChange={(e) => {
              if (e.target.files[0]) {
                setFile(e.target.files[0])
                setError(null)
              }
            }}
          />
          
          {!file ? (
            <div 
              {...getRootProps()} 
              className={clsx(styles.dropArea, isDragging && styles.dragging, error && styles.error)}
            >
              <input {...getInputProps()} />
              <div className={styles.dropIcon}>
                <MdCloudUpload size={48} />
              </div>
              <div className={styles.dropText}>
                <h4>Glissez et déposez votre document</h4>
                <p>ou cliquez pour parcourir</p>
              </div>
              <div className={styles.dropFormats}>
                {["PDF", "JPG", "PNG", "WebP"].map(f => (
                  <span key={f}>{f}</span>
                ))}
                <span className={styles.dropLimit}>10 Mo max</span>
              </div>
            </div>
          ) : (
            <div className={styles.fileCard}>
              <div className={styles.fileIcon}>
                <MdInsertDriveFile size={28} />
              </div>
              <div className={styles.fileDetails}>
                <span className={styles.fileName}>{file.name}</span>
                <span className={styles.fileSize}>{formatSize(file.size / 1024)}</span>
              </div>
              <button className={styles.fileRemove} onClick={() => setFile(null)}>
                <MdClose size={20} />
              </button>
            </div>
          )}
          
          {error && <div className={styles.errorMessage}>{error}</div>}
          
          {file && (
            <div className={styles.notesSection}>
              <textarea
                className={styles.notesArea}
                placeholder="Ajouter une note (optionnel)..."
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={2}
              />
              <button 
                className={styles.submitBtn}
                onClick={handleSubmit}
                disabled={uploading}
              >
                {uploading ? (
                  <>
                    <span className={styles.spinner}></span>
                    Analyse en cours...
                  </>
                ) : (
                  <>
                    <MdVerified size={20} />
                    Vérifier le document
                  </>
                )}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className={styles.cameraModal}>
          <div className={styles.cameraHeader}>
            <button className={styles.cameraBack} onClick={stopCamera}>
              <MdArrowBack size={20} />
            </button>
            <h3>Scanner un document</h3>
            <div className={styles.cameraHeaderSpacer}></div>
          </div>
          
          <div className={styles.cameraPreview}>
            <video ref={videoRef} autoPlay playsInline className={styles.cameraVideo} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            <div className={styles.scanOverlay}>
              <div className={styles.scanGuide}></div>
              <div className={styles.scanCorners}>
                <span></span><span></span><span></span><span></span>
              </div>
            </div>
          </div>
          
          <div className={styles.cameraActions}>
            <button className={styles.camActionBtn} onClick={switchCamera}>
              <MdFlipCameraAndroid size={22} />
              <span>Retourner</span>
            </button>
            <button className={styles.captureBtn} onClick={capturePhoto}>
              <div className={styles.captureInner}></div>
            </button>
            <button className={styles.camActionBtn} onClick={stopCamera}>
              <MdStop size={22} />
              <span>Annuler</span>
            </button>
          </div>
          
          <p className={styles.cameraHint}>
            Placez le document bien éclairé et centré dans le cadre
          </p>
        </div>
      )}
    </div>
  )
}

function ResultCard({ doc, onExportPDF, onCopyHash, exporting }) {
  if (!doc) return null
  
  const statusConfig = {
    valide: { icon: MdCheckCircle, color: "#10b981", label: "Document valide", description: "Le document a été vérifié avec succès" },
    invalide: { icon: MdCancel, color: "#ef4444", label: "Document invalide", description: "Le document ne répond pas aux critères" },
    suspect: { icon: MdWarning, color: "#f59e0b", label: "Anomalies détectées", description: "Des incohérences ont été identifiées" },
    en_cours: { icon: MdHourglassEmpty, color: "#f59e0b", label: "Analyse en cours", description: "L'analyse est en cours de traitement" },
    en_attente: { icon: MdHourglassEmpty, color: "#94a3b8", label: "En attente", description: "Le document est en file d'attente" },
    erreur: { icon: MdCancel, color: "#ef4444", label: "Erreur de traitement", description: "Une erreur est survenue lors de l'analyse" }
  }
  
  const cfg = statusConfig[doc.status] || statusConfig.en_attente
  const Icon = cfg.icon
  
  return (
    <div className={styles.resultContainer}>
      <div className={styles.resultStatus}>
        <div className={clsx(styles.statusIcon, styles[`status${doc.status}`])}>
          <Icon size={32} />
        </div>
        <div className={styles.statusInfo}>
          <h2>{cfg.label}</h2>
          <p>{cfg.description}</p>
        </div>
        <div className={styles.statusActions}>
          <button className={styles.actionPdf} onClick={() => onExportPDF(doc)} disabled={exporting}>
            <MdFileDownload size={18} />
            Rapport PDF
          </button>
          <button className={styles.actionCopy} onClick={() => onCopyHash(doc.sha256_hash)}>
            <MdContentCopy size={18} />
            Copier hash
          </button>
        </div>
      </div>
      
      <div className={styles.metricsPanel}>
        <div className={styles.metric}>
          <div className={styles.metricIcon}><MdScore size={20} /></div>
          <div className={styles.metricContent}>
            <span className={styles.metricLabel}>Score de confiance</span>
            <strong className={styles.metricValue}>{formatScore(doc.verification_score)}</strong>
          </div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricIcon}><MdTimer size={20} /></div>
          <div className={styles.metricContent}>
            <span className={styles.metricLabel}>Temps de traitement</span>
            <strong className={styles.metricValue}>{formatMs(doc.processing_time_ms)}</strong>
          </div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricIcon}><MdOutlineSecurity size={20} /></div>
          <div className={styles.metricContent}>
            <span className={styles.metricLabel}>Confiance IA</span>
            <strong className={styles.metricValue}>{formatScore(doc.classification_confidence)}</strong>
          </div>
        </div>
        <div className={styles.metric}>
          <div className={styles.metricIcon}><MdCalendarToday size={20} /></div>
          <div className={styles.metricContent}>
            <span className={styles.metricLabel}>Date d'analyse</span>
            <strong className={styles.metricValue}>{formatDate(doc.created_at)}</strong>
          </div>
        </div>
      </div>
      
      <div className={styles.documentMeta}>
        <div className={styles.metaBadges}>
          <DocTypeBadge type={doc.document_type} />
          <StatusBadge status={doc.status} />
        </div>
        <div className={styles.metaFilename}>
          <span className={styles.metaLabel}>Document original</span>
          <span className={styles.metaValue}>{doc.original_filename}</span>
        </div>
      </div>
      
      {doc.extracted_data && Object.keys(doc.extracted_data).length > 0 && (
        <div className={styles.dataSection}>
          <h3 className={styles.sectionTitle}>
            <MdDescription size={18} />
            Données extraites
          </h3>
          <div className={styles.dataGrid}>
            {Object.entries(doc.extracted_data).map(([key, value]) => (
              <div key={key} className={styles.dataItem}>
                <span className={styles.dataKey}>{key.replace(/_/g, " ")}</span>
                <span className={styles.dataValue}>{String(value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {doc.anomalies?.length > 0 && (
        <div className={styles.anomaliesSection}>
          <h3 className={clsx(styles.sectionTitle, styles.warning)}>
            <MdOutlineErrorOutline size={18} />
            Anomalies détectées
          </h3>
          <ul className={styles.anomaliesList}>
            {doc.anomalies.map((anomaly, idx) => (
              <li key={idx}>
                <span className={styles.anomalyDot}></span>
                {anomaly}
              </li>
            ))}
          </ul>
        </div>
      )}
      
      {doc.sha256_hash && (
        <div className={styles.hashSection}>
          <MdShield size={16} />
          <span className={styles.hashLabel}>Empreinte numérique SHA-256</span>
          <code className={styles.hashValue}>{doc.sha256_hash.slice(0, 32)}...</code>
        </div>
      )}
      
      <div className={styles.resultFooter}>
        <div className={styles.footerStamp}>
          <MdVerified size={14} />
          <span>Vérifié par SenVerify AI</span>
        </div>
      </div>
    </div>
  )
}

export function VerifyPage() {
  const { uploading, uploadDocument } = useDocumentStore()
  const [result, setResult] = useState(null)
  const [polling, setPolling] = useState(false)
  const [exporting, setExporting] = useState(false)
  
  const handleUpload = async (file, notes) => {
    const toastId = toast.loading("Envoi du document...")
    try {
      const doc = await uploadDocument(file, notes)
      toast.success("Document soumis avec succès !", { id: toastId })
      setResult(doc)
      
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
          } catch {
            clearInterval(interval)
            setPolling(false)
          }
        }, 2000)
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur lors de l'envoi", { id: toastId })
    }
  }
  
  const handleExportPDF = async (doc) => {
    setExporting(true)
    const toastId = toast.loading("Génération du rapport PDF...")
    try {
      await documentService.exportPDF(doc.id)
      toast.success("Rapport PDF téléchargé avec succès !", { id: toastId })
    } catch (err) {
      toast.error("Erreur lors de la génération du PDF", { id: toastId })
    } finally {
      setExporting(false)
    }
  }
  
  const handleCopyHash = (hash) => {
    if (!hash) return
    navigator.clipboard.writeText(hash)
    toast.success("Hash copié dans le presse-papier")
  }
  
  const features = [
    { icon: MdOutlineSpeed, title: "Ultra rapide", desc: "Résultats en moins de 30 secondes" },
    { icon: MdOutlineAnalytics, title: "IA avancée", desc: "Précision de 99%" },
    { icon: MdOutlineSecurity, title: "Sécurisé", desc: "Chiffrement SHA-256" },
    { icon: MdOutlineCheckCircle, title: "Certifié", desc: "Conforme aux normes" }
  ]
  
  const documentTypes = [
    { emoji: "🪪", name: "CNI", desc: "Carte Nationale d'Identité" },
    { emoji: "📘", name: "Passeport", desc: "Passeport biométrique" },
    { emoji: "🔢", name: "NINA", desc: "N° Identification Nationale" },
    { emoji: "⚡", name: "SENELEC", desc: "Facture d'électricité" },
    { emoji: "💧", name: "SONES", desc: "Facture d'eau" },
    { emoji: "📄", name: "Attestation", desc: "Attestations diverses" }
  ]
  
  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <div className={styles.headerIcon}>
              <MdVerified size={32} />
            </div>
            <div className={styles.headerText}>
              <h1>Vérification de documents</h1>
              <p>Analyse automatisée par intelligence artificielle — Résultats en quelques secondes</p>
            </div>
          </div>
        </div>
        
        {/* Main Content */}
        <div className={styles.mainGrid}>
          {/* Left Column - Upload */}
          <div className={styles.uploadColumn}>
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>
                <MdCloudUpload size={20} />
                Soumettre un document
              </h2>
              <UploadZone onUpload={handleUpload} uploading={uploading} />
            </div>
            
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>
                <MdDescription size={20} />
                Documents supportés
              </h2>
              <div className={styles.docTypesList}>
                {documentTypes.map(doc => (
                  <div key={doc.name} className={styles.docType}>
                    <span className={styles.docTypeEmoji}>{doc.emoji}</span>
                    <div>
                      <strong>{doc.name}</strong>
                      <p>{doc.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>
                <MdOutlineSpeed size={20} />
                Pourquoi SenVerify ?
              </h2>
              <div className={styles.featuresList}>
                {features.map(f => {
                  const Icon = f.icon
                  return (
                    <div key={f.title} className={styles.feature}>
                      <Icon size={20} />
                      <div>
                        <strong>{f.title}</strong>
                        <p>{f.desc}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
          
          {/* Right Column - Results */}
          <div className={styles.resultsColumn}>
            {result ? (
              <div className={styles.resultsWrapper}>
                {polling && (
                  <div className={styles.pollingStatus}>
                    <div className={styles.pollingSpinner}></div>
                    <span>Analyse en cours... Veuillez patienter</span>
                  </div>
                )}
                <ResultCard 
                  doc={result} 
                  onExportPDF={handleExportPDF}
                  onCopyHash={handleCopyHash}
                  exporting={exporting}
                />
              </div>
            ) : (
              <div className={styles.emptyResults}>
                <div className={styles.emptyIcon}>📄</div>
                <h3>Aucune vérification</h3>
                <p>Sélectionnez ou scannez un document pour lancer l'analyse</p>
                <div className={styles.emptyTips}>
                  <div className={styles.tip}>
                    <MdCamera size={14} />
                    <span>Scannez avec votre caméra</span>
                  </div>
                  <div className={styles.tip}>
                    <MdInsertDriveFile size={14} />
                    <span>Importez un fichier existant</span>
                  </div>
                  <div className={styles.tip}>
                    <MdCloudUpload size={14} />
                    <span>Glissez-déposez directement</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}