import { useState, useCallback } from "react"
import { useDocumentStore } from "../store/documentStore"
import { documentService } from "../services/document.service"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import { formatDate, formatScore, formatMs } from "../utils/formatters"
import { useDropzone } from "react-dropzone"
import toast, { Toaster } from "react-hot-toast"
import { MAX_FILE_SIZE } from "../utils/constants"
import { MdCloudUpload, MdInsertDriveFile, MdClose, MdCheckCircle, MdCancel, MdWarning, MdShield, MdHistory } from "react-icons/md"
import { useAuthStore } from "../store/authStore"
import styles from "./ClientPage.module.css"
import clsx from "clsx"

function UploadZone({ onUpload, uploading }) {
  const [file, setFile] = useState(null)
  const [notes, setNotes] = useState("")
  const [error, setError] = useState(null)

  const onDrop = useCallback((accepted, rejected) => {
    setError(null)
    if (rejected.length > 0) { setError("Format ou taille invalide"); return }
    if (accepted[0]) setFile(accepted[0])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, multiple: false, maxSize: MAX_FILE_SIZE,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"], "application/pdf": [".pdf"] }
  })

  const handleSubmit = async () => {
    if (!file) return
    await onUpload(file, notes)
    setFile(null); setNotes("")
  }

  return (
    <div className={styles.uploadBox}>
      {!file ? (
        <div {...getRootProps()} className={clsx(styles.dropzone, isDragActive && styles.active, error && styles.error)}>
          <input {...getInputProps()} />
          <div className={styles.dropContent}>
            <div className={styles.uploadCircle}><MdCloudUpload size={40} /></div>
            <h3>{isDragActive ? "Deposez ici..." : "Glissez votre document"}</h3>
            <p>ou <strong>cliquez pour choisir</strong></p>
            <div className={styles.formats}>
              {["JPG", "PNG", "PDF", "WebP"].map(f => <span key={f}>{f}</span>)}
              <span className={styles.maxSize}>Max 10 Mo</span>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.fileRow}>
          <MdInsertDriveFile size={28} className={styles.fileIcon} />
          <div className={styles.fileInfo}>
            <span className={styles.fileName}>{file.name}</span>
            <span className={styles.fileSize}>{(file.size / 1024).toFixed(0)} Ko</span>
          </div>
          <button className={styles.removeBtn} onClick={() => setFile(null)}><MdClose size={18} /></button>
        </div>
      )}
      {error && <p className={styles.errorMsg}>{error}</p>}
      {file && <textarea className={styles.notes} placeholder="Notes optionnelles..." value={notes} onChange={e => setNotes(e.target.value)} rows={2} />}
      <Button onClick={handleSubmit} disabled={!file} loading={uploading} fullWidth size="lg" icon={<MdCloudUpload />}>
        {uploading ? "Verification en cours..." : "Verifier mon document"}
      </Button>
    </div>
  )
}

function ResultBox({ doc }) {
  if (!doc) return null
  const STATUS_CFG = {
    valide:     { icon: MdCheckCircle, color: "green",  msg: "Document valide !" },
    invalide:   { icon: MdCancel,      color: "red",    msg: "Document invalide" },
    suspect:    { icon: MdWarning,     color: "orange", msg: "Verification manuelle requise" },
    en_cours:   { icon: MdShield,      color: "gold",   msg: "Analyse en cours..." },
    en_attente: { icon: MdShield,      color: "gold",   msg: "En attente..." },
    erreur:     { icon: MdCancel,      color: "red",    msg: "Erreur de traitement" },
  }
  const cfg = STATUS_CFG[doc.status] || STATUS_CFG.en_attente
  const Icon = cfg.icon

  return (
    <div className={clsx(styles.resultBox, styles["rb_" + cfg.color])}>
      <div className={styles.resultTop}>
        <div className={clsx(styles.resultIcon, styles["ri_" + cfg.color])}><Icon size={32} /></div>
        <div>
          <h3>{cfg.msg}</h3>
          <p>{doc.original_filename}</p>
        </div>
        <div className={styles.resultBadges}>
          <DocTypeBadge type={doc.document_type} />
          <StatusBadge status={doc.status} />
        </div>
      </div>
      <div className={styles.scoreRow}>
        <div className={styles.scoreItem}>
          <span className={styles.scoreLabel}>Score</span>
          <span className={styles.scoreVal}>{formatScore(doc.verification_score)}</span>
        </div>
        <div className={styles.scoreItem}>
          <span className={styles.scoreLabel}>Duree</span>
          <span className={styles.scoreVal}>{formatMs(doc.processing_time_ms)}</span>
        </div>
        <div className={styles.scoreItem}>
          <span className={styles.scoreLabel}>Confiance IA</span>
          <span className={styles.scoreVal}>{formatScore(doc.classification_confidence)}</span>
        </div>
      </div>
      {doc.extracted_data && Object.keys(doc.extracted_data).length > 0 && (
        <div className={styles.dataSection}>
          <h4>Informations extraites</h4>
          <div className={styles.dataGrid}>
            {Object.entries(doc.extracted_data).map(([k, v]) => (
              <div key={k} className={styles.dataItem}>
                <span className={styles.dataKey}>{k}</span>
                <span className={styles.dataVal}>{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {doc.anomalies?.length > 0 && (
        <div className={styles.anomalySection}>
          <h4>Anomalies detectees</h4>
          <ul>{doc.anomalies.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </div>
      )}
      {doc.sha256_hash && (
        <div className={styles.hashRow}>
          <MdShield size={13} /><span>SHA-256 : </span><code>{doc.sha256_hash}</code>
        </div>
      )}
      <p className={styles.resultDate}>Analyse le {formatDate(doc.created_at)}</p>
    </div>
  )
}

export function ClientPage() {
  const { user } = useAuthStore()
  const { uploading, uploadDocument, documents, fetchDocuments } = useDocumentStore()
  const [result, setResult] = useState(null)
  const [polling, setPolling] = useState(false)
  const [showHistory, setShowHistory] = useState(false)

  const handleUpload = async (file, notes) => {
    const toastId = toast.loading("Envoi en cours...")
    try {
      const doc = await uploadDocument(file, notes)
      toast.success("Document soumis !", { id: toastId })
      setResult(doc)
      setShowHistory(false)
      if (doc?.id) {
        setPolling(true)
        let attempts = 0
        const iv = setInterval(async () => {
          attempts++
          try {
            const updated = await documentService.get(doc.id)
            setResult(updated)
            if (!["en_attente", "en_cours"].includes(updated.status) || attempts > 20) {
              clearInterval(iv); setPolling(false)
              fetchDocuments({ limit: 10 })
            }
          } catch { clearInterval(iv); setPolling(false) }
        }, 2000)
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur", { id: toastId })
    }
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      <div className={styles.topBar}>
        <div className={styles.welcome}>
          <h1>Mon espace verification</h1>
          <p>Bonjour <strong>{user?.full_name?.split(" ")[0]}</strong>, soumettez vos documents pour verification</p>
        </div>
        <button className={clsx(styles.histBtn, showHistory && styles.histActive)} onClick={() => { setShowHistory(!showHistory); if (!showHistory) fetchDocuments({ limit: 20 }) }}>
          <MdHistory size={18} />
          Mes documents
        </button>
      </div>

      {!showHistory ? (
        <div className={styles.mainLayout}>
          <div className={styles.leftPanel}>
            <div className={styles.card}>
              <h3>Soumettre un document</h3>
              <UploadZone onUpload={handleUpload} uploading={uploading} />
            </div>
            <div className={styles.card}>
              <h3>Documents acceptes</h3>
              <div className={styles.docList}>
                {[
                  { e: "🪪", n: "CNI", d: "Carte Nationale d Identite" },
                  { e: "📘", n: "Passeport", d: "Passeport biometrique" },
                  { e: "🔢", n: "NINA", d: "N. Identification Nationale" },
                  { e: "⚡", n: "SENELEC", d: "Facture electricite" },
                  { e: "💧", n: "SONES", d: "Facture eau" },
                  { e: "📄", n: "Attestation", d: "Attestations diverses" },
                ].map(d => (
                  <div key={d.n} className={styles.docItem}>
                    <span>{d.e}</span>
                    <div><strong>{d.n}</strong><p>{d.d}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className={styles.rightPanel}>
            {result ? (
              <div>
                {polling && (
                  <div className={styles.pollingBanner}>
                    <div className={styles.pollingDot} />
                    Analyse IA en cours — veuillez patienter...
                  </div>
                )}
                <ResultBox doc={result} />
              </div>
            ) : (
              <div className={styles.empty}>
                <div className={styles.emptyIcon}>🔍</div>
                <h3>Aucune verification</h3>
                <p>Deposez un document pour lancer l analyse</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.historySection}>
          <h3>Mes documents ({documents.length})</h3>
          {documents.length === 0 ? (
            <div className={styles.empty}><div className={styles.emptyIcon}>📂</div><p>Aucun document soumis</p></div>
          ) : (
            <div className={styles.histList}>
              {documents.map(doc => (
                <div key={doc.id} className={styles.histItem} onClick={() => { setResult(doc); setShowHistory(false) }}>
                  <div className={styles.histInfo}>
                    <span className={styles.histName}>{doc.original_filename}</span>
                    <span className={styles.histDate}>{formatDate(doc.created_at)}</span>
                  </div>
                  <div className={styles.histBadges}>
                    <DocTypeBadge type={doc.document_type} />
                    <StatusBadge status={doc.status} />
                  </div>
                  <span className={styles.histScore}>{formatScore(doc.verification_score)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}