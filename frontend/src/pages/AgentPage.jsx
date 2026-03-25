import { useEffect, useState } from "react"
import { useDocumentStore } from "../store/documentStore"
import { useAuthStore } from "../store/authStore"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import { formatDate, formatScore, formatMs, formatSize } from "../utils/formatters"
import { documentService } from "../services/document.service"
import api from "../services/api"
import toast, { Toaster } from "react-hot-toast"
import { MdSearch, MdFilterList, MdComment, MdVerified, MdDownload, MdRefresh, MdWarning, MdCheckCircle, MdCancel, MdShield, MdPictureAsPdf } from "react-icons/md"
import styles from "./AgentPage.module.css"
import clsx from "clsx"

export function AgentPage() {
  const { user } = useAuthStore()
  const { documents, loading, fetchDocuments } = useDocumentStore()
  const [selected, setSelected] = useState(null)
  const [comment, setComment] = useState("")
  const [search, setSearch] = useState("")
  const [statusF, setStatusF] = useState("Tous")
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => { fetchDocuments({ limit: 100 }) }, [])

  const filtered = documents.filter(d => {
    const matchS  = !search || d.original_filename.toLowerCase().includes(search.toLowerCase())
    const matchSt = statusF === "Tous" || d.status === statusF
    return matchS && matchSt
  })

  const handleValidate = async (docId, newStatus) => {
    try {
      await api.patch("/documents/" + docId, { status: newStatus })
      toast.success("Statut mis a jour")
      fetchDocuments({ limit: 100 })
      if (selected?.id === docId) setSelected({ ...selected, status: newStatus })
    } catch { toast.error("Erreur mise a jour") }
  }

  const handleComment = async () => {
    if (!comment.trim() || !selected) return
    setSaving(true)
    try {
      await api.patch("/documents/" + selected.id, { notes: comment })
      toast.success("Commentaire enregistre")
      setComment("")
      fetchDocuments({ limit: 100 })
    } catch { toast.error("Erreur") }
    finally { setSaving(false) }
  }

  const handleExportPDF = async (docId) => {
    setExporting(true)
    try {
      await documentService.exportPDF(docId)
      toast.success("PDF telecharge !")
    } catch { toast.error("Erreur export PDF") }
    finally { setExporting(false) }
  }

  const handleExportAllPDF = async () => {
    setExporting(true)
    try {
      await documentService.exportAllPDF()
      toast.success("Rapport global telecharge !")
    } catch { toast.error("Erreur export PDF global") }
    finally { setExporting(false) }
  }

  const getStatusIcon = (status) => {
    if (status === "valide")   return <MdCheckCircle size={16} className={styles.iconGreen} />
    if (status === "invalide") return <MdCancel size={16} className={styles.iconRed} />
    if (status === "suspect")  return <MdWarning size={16} className={styles.iconOrange} />
    return <MdShield size={16} className={styles.iconGold} />
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />

      <div className={styles.header}>
        <div>
          <h1>Espace Agent</h1>
          <p>Agent : <strong>{user?.full_name}</strong> — {user?.organization || "SenVerify"}</p>
        </div>
        <div className={styles.headerActions}>
          <Button icon={<MdPictureAsPdf />} variant="outline" loading={exporting} onClick={handleExportAllPDF}>
            Rapport global PDF
          </Button>
          <Button icon={<MdRefresh />} variant="ghost" onClick={() => fetchDocuments({ limit: 100 })}>
            Actualiser
          </Button>
        </div>
      </div>

      <div className={styles.layout}>
        <div className={styles.listPanel}>
          <div className={styles.filters}>
            <div className={styles.searchWrap}>
              <MdSearch size={16} />
              <input type="text" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className={styles.filterRow}>
              <MdFilterList size={16} />
              <select value={statusF} onChange={e => setStatusF(e.target.value)}>
                {["Tous","en_attente","en_cours","valide","invalide","suspect","erreur"].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className={styles.docCount}>{filtered.length} document{filtered.length !== 1 ? "s" : ""}</div>
          {loading ? (
            <div className={styles.loadingList}>{[...Array(5)].map((_,i) => <div key={i} className={"skeleton "+styles.skRow} />)}</div>
          ) : filtered.length === 0 ? (
            <div className={styles.emptyList}><span>📭</span><p>Aucun document</p></div>
          ) : (
            <div className={styles.docList}>
              {filtered.map(doc => (
                <div key={doc.id} className={clsx(styles.docItem, selected?.id === doc.id && styles.selected)} onClick={() => { setSelected(doc); setComment(doc.notes || "") }}>
                  <div className={styles.docItemTop}>
                    {getStatusIcon(doc.status)}
                    <span className={styles.docName}>{doc.original_filename}</span>
                    <DocTypeBadge type={doc.document_type} />
                  </div>
                  <div className={styles.docItemBot}>
                    <span>{formatDate(doc.created_at)}</span>
                    <span>{formatScore(doc.verification_score)}</span>
                    <StatusBadge status={doc.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.detailPanel}>
          {selected ? (
            <div className={styles.detail}>
              <div className={styles.detailHeader}>
                <h3>{selected.original_filename}</h3>
                <div className={styles.detailBadges}>
                  <DocTypeBadge type={selected.document_type} />
                  <StatusBadge status={selected.status} />
                  <Button size="sm" variant="secondary" icon={<MdPictureAsPdf />} loading={exporting} onClick={() => handleExportPDF(selected.id)}>
                    PDF
                  </Button>
                </div>
              </div>

              <div className={styles.metricsRow}>
                {[
                  { label: "Score",    value: formatScore(selected.verification_score) },
                  { label: "Duree",    value: formatMs(selected.processing_time_ms) },
                  { label: "Taille",   value: formatSize(selected.file_size) },
                  { label: "Confiance",value: formatScore(selected.classification_confidence) },
                ].map(m => (
                  <div key={m.label} className={styles.metric}>
                    <span className={styles.metricLabel}>{m.label}</span>
                    <span className={styles.metricVal}>{m.value}</span>
                  </div>
                ))}
              </div>

              {selected.extracted_data && Object.keys(selected.extracted_data).length > 0 && (
                <div className={styles.section}>
                  <h4>Donnees extraites</h4>
                  <div className={styles.dataGrid}>
                    {Object.entries(selected.extracted_data).map(([k,v]) => (
                      <div key={k} className={styles.dataItem}>
                        <span className={styles.dataKey}>{k}</span>
                        <span className={styles.dataVal}>{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.validation_details && (
                <div className={styles.section}>
                  <h4>Details validation IA</h4>
                  <div className={styles.checksGrid}>
                    {Object.entries(selected.validation_details).map(([k,v]) => (
                      <div key={k} className={clsx(styles.check, v===true ? styles.checkOk : v===false ? styles.checkFail : styles.checkInfo)}>
                        <span>{v===true?"✓":v===false?"✗":"~"}</span>
                        <span>{k.replace(/_/g," ")}</span>
                        {typeof v !== "boolean" && <span className={styles.checkVal}>{String(v)}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.anomalies?.length > 0 && (
                <div className={styles.section}>
                  <h4 className={styles.anomalyTitle}>Anomalies ({selected.anomalies.length})</h4>
                  <ul className={styles.anomalyList}>{selected.anomalies.map((a,i) => <li key={i}>{a}</li>)}</ul>
                </div>
              )}

              {selected.sha256_hash && (
                <div className={styles.hashRow}>
                  <MdShield size={13}/><span>SHA-256 :</span><code>{selected.sha256_hash}</code>
                </div>
              )}

              <div className={styles.agentActions}>
                <h4>Action agent</h4>
                <div className={styles.actionBtns}>
                  <Button size="sm" variant="secondary" icon={<MdCheckCircle />} onClick={() => handleValidate(selected.id,"valide")}>Valider</Button>
                  <Button size="sm" variant="outline"   icon={<MdWarning />}     onClick={() => handleValidate(selected.id,"suspect")}>Suspect</Button>
                  <Button size="sm" variant="danger"    icon={<MdCancel />}      onClick={() => handleValidate(selected.id,"invalide")}>Rejeter</Button>
                </div>
              </div>

              <div className={styles.commentSection}>
                <h4><MdComment size={15}/> Commentaire agent</h4>
                <textarea placeholder="Ajouter un commentaire..." value={comment} onChange={e => setComment(e.target.value)} rows={3} />
                <Button size="sm" loading={saving} onClick={handleComment} disabled={!comment.trim()}>Enregistrer</Button>
                {selected.notes && <div className={styles.existingNote}><strong>Note :</strong> {selected.notes}</div>}
              </div>
            </div>
          ) : (
            <div className={styles.noSelection}>
              <MdVerified size={48} className={styles.noSelIcon} />
              <h3>Selectionnez un document</h3>
              <p>Cliquez sur un document pour voir les details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}