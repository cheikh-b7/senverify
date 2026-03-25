// ============================================================
// COMPOSANT : LandingVerifySection.jsx
// À ajouter dans frontend/src/components/landing/
// Vérification publique sans compte depuis la Landing Page
// ============================================================

import { useState, useCallback, useRef } from "react"
import { useDropzone } from "react-dropzone"
import {
  MdCloudUpload, MdCameraAlt, MdInsertDriveFile, MdClose,
  MdCheckCircle, MdCancel, MdWarning, MdShield, MdArrowForward,
  MdRefresh, MdVerified, MdTimer, MdSecurity, MdSearch
} from "react-icons/md"
import styles from "./LandingVerifySection.module.css"
import clsx from "clsx"

const API_BASE = "/api/v1"

// ── Formatters ──────────────────────────────────────────────
const fmtScore  = (s) => s == null ? "—" : Math.round(s * 100) + "%"
const fmtMs     = (ms) => ms == null ? "—" : ms < 1000 ? Math.round(ms) + " ms" : (ms/1000).toFixed(1) + " s"
const fmtSize   = (bytes) => bytes < 1024*1024 ? Math.round(bytes/1024) + " Ko" : (bytes/(1024*1024)).toFixed(1) + " Mo"

// ── Labels ───────────────────────────────────────────────────
const STATUS_CFG = {
  valide:     { label: "Document valide",           color: "green",  icon: MdCheckCircle },
  invalide:   { label: "Document invalide",          color: "red",    icon: MdCancel },
  suspect:    { label: "Anomalies détectées",        color: "orange", icon: MdWarning },
  traitement: { label: "Analyse en cours…",          color: "gold",   icon: MdTimer },
  erreur:     { label: "Erreur de traitement",       color: "red",    icon: MdCancel },
}

const DOC_LABELS = {
  cni: "CNI", passeport: "Passeport", nina: "NINA",
  senelec: "SENELEC", sones: "SONES", attestation: "Attestation", inconnu: "Inconnu"
}

// ── ResultCard ───────────────────────────────────────────────
function ResultCard({ result, onReset }) {
  const cfg = STATUS_CFG[result.status] || STATUS_CFG.suspect
  const Icon = cfg.icon

  return (
    <div className={clsx(styles.resultCard, styles[`rc_${cfg.color}`])}>
      {/* En-tête statut */}
      <div className={styles.resultHeader}>
        <div className={clsx(styles.resultIconWrap, styles[`ri_${cfg.color}`])}>
          <Icon size={32} />
        </div>
        <div className={styles.resultHeaderText}>
          <h3>{cfg.label}</h3>
          <div className={styles.resultBadges}>
            <span className={clsx(styles.badge, styles[`badge_${cfg.color}`])}>
              {result.status?.toUpperCase()}
            </span>
            {result.document_type && result.document_type !== "inconnu" && (
              <span className={clsx(styles.badge, styles.badge_green)}>
                {DOC_LABELS[result.document_type] || result.document_type.toUpperCase()}
              </span>
            )}
          </div>
        </div>
        <button className={styles.resetBtn} onClick={onReset} title="Nouvelle vérification">
          <MdRefresh size={20} />
        </button>
      </div>

      {/* Métriques */}
      <div className={styles.metricsRow}>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Score</span>
          <span className={clsx(
            styles.metricVal,
            result.score >= 0.65 ? styles.valGreen : result.score >= 0.4 ? styles.valOrange : styles.valRed
          )}>
            {fmtScore(result.score)}
          </span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Confiance IA</span>
          <span className={styles.metricVal}>{fmtScore(result.confidence)}</span>
        </div>
        <div className={styles.metric}>
          <span className={styles.metricLabel}>Durée</span>
          <span className={styles.metricVal}>{fmtMs(result.processing_time_ms)}</span>
        </div>
      </div>

      {/* Données extraites */}
      {result.extracted_data && Object.keys(result.extracted_data).length > 0 && (
        <div className={styles.resultSection}>
          <h4>Informations extraites</h4>
          <div className={styles.dataGrid}>
            {Object.entries(result.extracted_data).map(([k, v]) => (
              <div key={k} className={styles.dataItem}>
                <span className={styles.dataKey}>{k.replace(/_/g, " ")}</span>
                <span className={styles.dataVal}>{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Anomalies */}
      {result.anomalies?.length > 0 && (
        <div className={styles.resultSection}>
          <h4 className={styles.anomalyTitle}>⚠ Anomalies détectées</h4>
          <ul className={styles.anomalyList}>
            {result.anomalies.map((a, i) => (
              <li key={i} className={clsx("CRITIQUE" in a.toUpperCase() ? styles.anomalyCrit : styles.anomalyWarn)}>
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* SHA-256 */}
      {result.sha256 && (
        <div className={styles.hashRow}>
          <MdShield size={13} />
          <span>SHA-256 :</span>
          <code>{result.sha256.slice(0, 32)}…</code>
        </div>
      )}

      {/* CTA inscription */}
      <div className={styles.resultCta}>
        <p>Sauvegardez vos résultats et accédez à l'historique complet</p>
        <a href="/register" className={styles.ctaBtn}>
          Créer un compte gratuit <MdArrowForward size={16} />
        </a>
      </div>
    </div>
  )
}

// ── Composant principal ───────────────────────────────────────
export function LandingVerifySection() {
  const [file, setFile]       = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)
  const [mode, setMode]       = useState("upload") // "upload" | "camera"
  const [dragErr, setDragErr] = useState(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [cameraActive, setCameraActive] = useState(false)

  // ── Dropzone ─────────────────────────────────────────────
  const onDrop = useCallback((accepted, rejected) => {
    setDragErr(null)
    setError(null)
    if (rejected.length > 0) {
      setDragErr("Format ou taille invalide. Formats acceptés : JPG, PNG, PDF, WebP (max 10 Mo)")
      return
    }
    if (accepted[0]) {
      const f = accepted[0]
      setFile(f)
      if (f.type.startsWith("image/")) {
        setPreview(URL.createObjectURL(f))
      } else {
        setPreview(null)
      }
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

  // ── Caméra ───────────────────────────────────────────────
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
      setCameraActive(true)
    } catch {
      setError("Impossible d'accéder à la caméra. Autorisez l'accès dans les paramètres du navigateur.")
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    setCameraActive(false)
  }

  const capturePhoto = () => {
    if (!videoRef.current) return
    const canvas = document.createElement("canvas")
    canvas.width  = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0)
    canvas.toBlob((blob) => {
      const f = new File([blob], "scan_document.jpg", { type: "image/jpeg" })
      setFile(f)
      setPreview(URL.createObjectURL(blob))
      stopCamera()
    }, "image/jpeg", 0.92)
  }

  // ── Vérification ────────────────────────────────────────
  const handleVerify = async () => {
    if (!file) return
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const form = new FormData()
      form.append("file", file)

      const res = await fetch(`${API_BASE}/public/verify`, {
        method: "POST",
        body: form,
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Erreur ${res.status}`)
      }

      const data = await res.json()
      setResult(data)
    } catch (e) {
      setError(e.message || "Erreur lors de la vérification. Réessayez.")
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    setError(null)
    setDragErr(null)
    stopCamera()
  }

  // ── Rendu ────────────────────────────────────────────────
  return (
    <section className={styles.section} id="verifier">
      <div className={styles.sectionInner}>

        {/* En-tête */}
        <div className={styles.sectionHead}>
          <span className={styles.sectionTag}>
            <MdSearch size={13} /> Vérification instantanée
          </span>
          <h2>Vérifiez votre document maintenant</h2>
          <p>Sans inscription — résultat en moins de 30 secondes</p>
        </div>

        <div className={styles.layout}>
          {/* Panneau gauche — Upload / Caméra */}
          <div className={styles.leftPanel}>

            {/* Onglets mode */}
            {!result && (
              <div className={styles.modeTabs}>
                <button
                  className={clsx(styles.modeTab, mode === "upload" && styles.modeTabActive)}
                  onClick={() => { setMode("upload"); stopCamera() }}
                >
                  <MdCloudUpload size={18} />
                  <span>Télécharger</span>
                </button>
                <button
                  className={clsx(styles.modeTab, mode === "camera" && styles.modeTabActive)}
                  onClick={() => { setMode("camera"); if (mode !== "camera") startCamera() }}
                >
                  <MdCameraAlt size={18} />
                  <span>Scanner / Photo</span>
                </button>
              </div>
            )}

            {/* Mode Upload */}
            {mode === "upload" && !result && (
              <div className={styles.uploadArea}>
                {!file ? (
                  <div
                    {...getRootProps()}
                    className={clsx(
                      styles.dropzone,
                      isDragActive && styles.dropzoneActive,
                      dragErr && styles.dropzoneError
                    )}
                  >
                    <input {...getInputProps()} />
                    <div className={styles.dropzoneInner}>
                      <div className={styles.uploadIconCircle}>
                        <MdCloudUpload size={40} />
                      </div>
                      <h3>
                        {isDragActive
                          ? "Déposez le document ici…"
                          : "Glissez votre document ici"}
                      </h3>
                      <p>ou <strong>cliquez pour choisir</strong> un fichier</p>
                      <div className={styles.formatsRow}>
                        {["JPG", "PNG", "PDF", "WebP"].map(f => (
                          <span key={f} className={styles.formatChip}>{f}</span>
                        ))}
                        <span className={clsx(styles.formatChip, styles.maxChip)}>Max 10 Mo</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={styles.fileSelected}>
                    {preview ? (
                      <div className={styles.previewWrap}>
                        <img src={preview} alt="Aperçu document" className={styles.previewImg} />
                        <div className={styles.previewOverlay}>
                          <MdVerified size={28} className={styles.previewCheck} />
                        </div>
                      </div>
                    ) : (
                      <div className={styles.pdfPreview}>
                        <MdInsertDriveFile size={48} />
                        <span>{file.name}</span>
                      </div>
                    )}
                    <div className={styles.fileInfo}>
                      <span className={styles.fileName}>{file.name}</span>
                      <span className={styles.fileSize}>{fmtSize(file.size)}</span>
                      <button className={styles.removeFile} onClick={handleReset}>
                        <MdClose size={16} />
                      </button>
                    </div>
                  </div>
                )}

                {dragErr && <p className={styles.errorMsg}>{dragErr}</p>}
              </div>
            )}

            {/* Mode Caméra */}
            {mode === "camera" && !result && (
              <div className={styles.cameraArea}>
                {cameraActive && !file ? (
                  <div className={styles.cameraWrap}>
                    <video
                      ref={videoRef}
                      className={styles.cameraVideo}
                      playsInline
                      muted
                    />
                    <div className={styles.cameraOverlay}>
                      <div className={styles.cameraFrame} />
                    </div>
                    <p className={styles.cameraHint}>
                      Cadrez votre document dans le rectangle
                    </p>
                    <button className={styles.captureBtn} onClick={capturePhoto}>
                      <MdCameraAlt size={28} />
                    </button>
                  </div>
                ) : file ? (
                  <div className={styles.fileSelected}>
                    {preview && (
                      <div className={styles.previewWrap}>
                        <img src={preview} alt="Photo prise" className={styles.previewImg} />
                        <div className={styles.previewOverlay}>
                          <MdVerified size={28} className={styles.previewCheck} />
                        </div>
                      </div>
                    )}
                    <div className={styles.fileInfo}>
                      <span className={styles.fileName}>Photo capturée</span>
                      <span className={styles.fileSize}>{fmtSize(file.size)}</span>
                      <button className={styles.removeFile} onClick={() => { setFile(null); setPreview(null); startCamera() }}>
                        <MdClose size={16} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className={styles.cameraStart}>
                    <div className={styles.cameraStartIcon}>
                      <MdCameraAlt size={48} />
                    </div>
                    <p>Activez la caméra pour scanner votre document</p>
                    <button className={styles.startCameraBtn} onClick={startCamera}>
                      Activer la caméra
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Bouton vérifier */}
            {!result && (
              <button
                className={clsx(styles.verifyBtn, loading && styles.verifyBtnLoading)}
                onClick={handleVerify}
                disabled={!file || loading}
              >
                {loading ? (
                  <>
                    <span className={styles.spinner} />
                    Analyse IA en cours…
                  </>
                ) : (
                  <>
                    <MdSecurity size={20} />
                    Lancer la vérification
                  </>
                )}
              </button>
            )}

            {error && (
              <div className={styles.errorBanner}>
                <MdCancel size={18} />
                <span>{error}</span>
              </div>
            )}

            {/* Mentions */}
            {!result && (
              <div className={styles.securityNote}>
                <MdShield size={14} />
                <span>
                  Vérification anonyme — aucune donnée conservée après l'analyse •{" "}
                  Chiffrement SHA-256
                </span>
              </div>
            )}
          </div>

          {/* Panneau droit — Résultat ou placeholder */}
          <div className={styles.rightPanel}>
            {result ? (
              <ResultCard result={result} onReset={handleReset} />
            ) : (
              <div className={styles.placeholder}>
                <div className={styles.placeholderIllus}>
                  <div className={styles.placeholderDocs}>
                    {["🪪", "📘", "⚡", "📄"].map((e, i) => (
                      <div key={i} className={styles.placeholderDoc} style={{ animationDelay: `${i * 0.15}s` }}>
                        {e}
                      </div>
                    ))}
                  </div>
                  <div className={styles.placeholderScan}>
                    <div className={styles.scanLine} />
                  </div>
                </div>
                <h3>Résultat instantané</h3>
                <p>
                  Votre document sera analysé par notre IA en moins de 30 secondes.
                  Score de confiance, données extraites, détection de falsification.
                </p>
                <div className={styles.placeholderFeats}>
                  {[
                    { icon: "🔍", label: "OCR avancé" },
                    { icon: "🛡️", label: "Anti-fraude" },
                    { icon: "⚡", label: "Moins de 30s" },
                  ].map(f => (
                    <div key={f.label} className={styles.placeholderFeat}>
                      <span>{f.icon}</span>
                      <span>{f.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Documents supportés */}
        <div className={styles.docTypes}>
          <span className={styles.docTypesLabel}>Documents acceptés :</span>
          {[
            { e: "🪪", n: "CNI" },
            { e: "📘", n: "Passeport" },
            { e: "🔢", n: "NINA" },
            { e: "⚡", n: "SENELEC" },
            { e: "💧", n: "SONES" },
            { e: "📄", n: "Attestation" },
          ].map(d => (
            <div key={d.n} className={styles.docTypeChip}>
              <span>{d.e}</span>
              <span>{d.n}</span>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
