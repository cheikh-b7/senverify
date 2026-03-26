import { useEffect, useState } from "react"
import { useDocumentStore } from "../store/documentStore"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import { formatDate, formatScore, formatMs, formatSize } from "../utils/formatters"
import { documentService } from "../services/document.service"
import toast, { Toaster } from "react-hot-toast"
import { 
  MdRefresh, MdSearch, MdFilterList, MdClose, MdDelete, 
  MdVisibility, MdCheckCircle, MdCancel, MdWarning, 
  MdHourglassEmpty, MdShield, MdCalendarToday, 
  MdTimer, MdScore, MdDescription, MdChevronRight,
  MdFileDownload, MdPrint, MdShare
} from "react-icons/md"
import styles from "./HistoryPage.module.css"

const STATUS_OPTIONS = ["Tous", "en_attente", "en_cours", "valide", "invalide", "suspect", "erreur"]
const TYPE_OPTIONS = ["Tous", "cni", "passeport", "nina", "senelec", "sones", "attestation"]

const statusConfig = {
  valide: { icon: MdCheckCircle, color: "#10b981", bg: "#f0fdf4", label: "Valide" },
  invalide: { icon: MdCancel, color: "#ef4444", bg: "#fef2f2", label: "Invalide" },
  suspect: { icon: MdWarning, color: "#f59e0b", bg: "#fffbeb", label: "Suspect" },
  en_cours: { icon: MdHourglassEmpty, color: "#f59e0b", bg: "#fffbeb", label: "En cours" },
  en_attente: { icon: MdHourglassEmpty, color: "#94a3b8", bg: "#f8fafc", label: "En attente" },
  erreur: { icon: MdCancel, color: "#ef4444", bg: "#fef2f2", label: "Erreur" }
}

export function HistoryPage() {
  const { documents, loading, fetchDocuments } = useDocumentStore()
  const [search, setSearch] = useState("")
  const [statusF, setStatusF] = useState("Tous")
  const [typeF, setTypeF] = useState("Tous")
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [showDetail, setShowDetail] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetchDocuments({ limit: 100 })
  }, [])

  const handleDelete = async (doc) => {
    if (!confirm(`Supprimer définitivement "${doc.original_filename}" ? Cette action est irréversible.`)) return
    
    setDeleting(true)
    try {
      await documentService.delete(doc.id)
      toast.success("Document supprimé avec succès")
      fetchDocuments({ limit: 100 })
      if (selectedDoc?.id === doc.id) {
        setShowDetail(false)
        setSelectedDoc(null)
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur lors de la suppression")
    } finally {
      setDeleting(false)
    }
  }

  const handleViewDetail = (doc) => {
    setSelectedDoc(doc)
    setShowDetail(true)
  }

  const filtered = documents.filter(d => {
    const matchSearch = !search || d.original_filename.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusF === "Tous" || d.status === statusF
    const matchType = typeF === "Tous" || d.document_type === typeF
    return matchSearch && matchStatus && matchType
  })

  const getStatusIcon = (status) => {
    const config = statusConfig[status] || statusConfig.en_attente
    const Icon = config.icon
    return <Icon size={20} style={{ color: config.color }} />
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <h1>Historique des vérifications</h1>
          <p>{documents.length} document{documents.length !== 1 ? "s" : ""} au total</p>
        </div>
        <Button 
          icon={<MdRefresh />} 
          variant="outline" 
          onClick={() => fetchDocuments({ limit: 100 })}
          disabled={loading}
        >
          Actualiser
        </Button>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <MdSearch size={18} className={styles.searchIcon} />
          <input 
            type="text" 
            placeholder="Rechercher un document..." 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
        <div className={styles.filterGroup}>
          <MdFilterList size={18} className={styles.filterIcon} />
          <select value={statusF} onChange={e => setStatusF(e.target.value)}>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={typeF} onChange={e => setTypeF(e.target.value)}>
            {TYPE_OPTIONS.map(t => <option key={t} value={t}>{t.toUpperCase()}</option>)}
          </select>
        </div>
      </div>

      {/* Documents Grid */}
      {loading ? (
        <div className={styles.loadingGrid}>
          {[...Array(6)].map((_, i) => (
            <div key={i} className={styles.skeletonCard}>
              <div className={styles.skeletonHeader}></div>
              <div className={styles.skeletonLine}></div>
              <div className={styles.skeletonLine}></div>
              <div className={styles.skeletonFooter}></div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📭</div>
          <h3>Aucun document trouvé</h3>
          <p>Essayez de modifier vos filtres ou de soumettre un nouveau document</p>
        </div>
      ) : (
        <>
          <div className={styles.documentsGrid}>
            {filtered.map(doc => {
              const status = statusConfig[doc.status] || statusConfig.en_attente
              const StatusIcon = status.icon
              
              return (
                <div key={doc.id} className={styles.documentCard}>
                  <div className={styles.cardHeader}>
                    <div className={styles.fileIcon}>
                      <MdDescription size={24} />
                    </div>
                    <div className={styles.cardInfo}>
                      <h3 className={styles.fileName}>{doc.original_filename}</h3>
                      <div className={styles.cardBadges}>
                        <DocTypeBadge type={doc.document_type} />
                        <span className={`${styles.statusBadge} ${styles[doc.status]}`}>
                          <StatusIcon size={14} />
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className={styles.cardStats}>
                    <div className={styles.stat}>
                      <MdScore size={16} />
                      <span>Score</span>
                      <strong>{formatScore(doc.verification_score)}</strong>
                    </div>
                    <div className={styles.stat}>
                      <MdTimer size={16} />
                      <span>Durée</span>
                      <strong>{formatMs(doc.processing_time_ms)}</strong>
                    </div>
                    <div className={styles.stat}>
                      <MdCalendarToday size={16} />
                      <span>Date</span>
                      <strong>{formatDate(doc.created_at)}</strong>
                    </div>
                  </div>
                  
                  <div className={styles.cardFooter}>
                    <button 
                      className={styles.viewBtn}
                      onClick={() => handleViewDetail(doc)}
                    >
                      <MdVisibility size={18} />
                      Voir détails
                    </button>
                    <button 
                      className={styles.deleteBtn}
                      onClick={() => handleDelete(doc)}
                      disabled={deleting}
                    >
                      <MdDelete size={18} />
                      Supprimer
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Modal Détails */}
          {showDetail && selectedDoc && (
            <div className={styles.modal} onClick={() => setShowDetail(false)}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                  <h2>Détails du document</h2>
                  <button className={styles.closeModal} onClick={() => setShowDetail(false)}>
                    <MdClose size={24} />
                  </button>
                </div>
                
                <div className={styles.modalBody}>
                  <div className={styles.detailSection}>
                    <div className={styles.detailHeader}>
                      <div className={styles.detailIcon}>
                        <MdDescription size={32} />
                      </div>
                      <div className={styles.detailTitle}>
                        <h3>{selectedDoc.original_filename}</h3>
                        <div className={styles.detailBadges}>
                          <DocTypeBadge type={selectedDoc.document_type} />
                          <StatusBadge status={selectedDoc.status} />
                        </div>
                      </div>
                    </div>
                    
                    <div className={styles.detailMetrics}>
                      <div className={styles.metricCard}>
                        <MdScore size={20} />
                        <span>Score de confiance</span>
                        <strong>{formatScore(selectedDoc.verification_score)}</strong>
                      </div>
                      <div className={styles.metricCard}>
                        <MdTimer size={20} />
                        <span>Temps de traitement</span>
                        <strong>{formatMs(selectedDoc.processing_time_ms)}</strong>
                      </div>
                      <div className={styles.metricCard}>
                        <MdShield size={20} />
                        <span>Confiance IA</span>
                        <strong>{formatScore(selectedDoc.classification_confidence)}</strong>
                      </div>
                      <div className={styles.metricCard}>
                        <MdCalendarToday size={20} />
                        <span>Date d'analyse</span>
                        <strong>{formatDate(selectedDoc.created_at)}</strong>
                      </div>
                    </div>
                    
                    {selectedDoc.extracted_data && Object.keys(selectedDoc.extracted_data).length > 0 && (
                      <div className={styles.detailSection}>
                        <h4>Données extraites</h4>
                        <div className={styles.dataGrid}>
                          {Object.entries(selectedDoc.extracted_data).map(([key, value]) => (
                            <div key={key} className={styles.dataItem}>
                              <span className={styles.dataKey}>{key.replace(/_/g, " ")}</span>
                              <span className={styles.dataVal}>{String(value)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {selectedDoc.anomalies?.length > 0 && (
                      <div className={styles.detailSection}>
                        <h4 className={styles.anomalyTitle}>Anomalies détectées</h4>
                        <ul className={styles.anomalyList}>
                          {selectedDoc.anomalies.map((anomaly, idx) => (
                            <li key={idx}>{anomaly}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    
                    {selectedDoc.sha256_hash && (
                      <div className={styles.hashSection}>
                        <MdShield size={18} />
                        <span>SHA-256:</span>
                        <code>{selectedDoc.sha256_hash}</code>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className={styles.modalFooter}>
                  <button 
                    className={styles.deleteModalBtn}
                    onClick={() => {
                      handleDelete(selectedDoc)
                      setShowDetail(false)
                    }}
                  >
                    <MdDelete size={18} />
                    Supprimer le document
                  </button>
                  <button className={styles.closeModalBtn} onClick={() => setShowDetail(false)}>
                    Fermer
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}