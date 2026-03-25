import { useEffect, useState } from "react"
import { useDocumentStore } from "../store/documentStore"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { Button } from "../components/ui/Button"
import { formatDate, formatScore, formatMs, formatSize } from "../utils/formatters"
import { MdRefresh, MdSearch, MdFilterList } from "react-icons/md"
import styles from "./HistoryPage.module.css"

const STATUS_OPTIONS=["Tous","en_attente","en_cours","valide","invalide","suspect","erreur"]
const TYPE_OPTIONS=["Tous","cni","passeport","nina","senelec","sones","attestation"]

export function HistoryPage() {
  const {documents,loading,fetchDocuments}=useDocumentStore()
  const [search,setSearch]=useState("")
  const [statusF,setStatusF]=useState("Tous")
  const [typeF,setTypeF]=useState("Tous")

  useEffect(()=>{fetchDocuments({limit:100})},[])

  const filtered=documents.filter(d=>{
    const matchSearch=!search||d.original_filename.toLowerCase().includes(search.toLowerCase())
    const matchStatus=statusF==="Tous"||d.status===statusF
    const matchType=typeF==="Tous"||d.document_type===typeF
    return matchSearch&&matchStatus&&matchType
  })

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div><h1>Historique</h1><p>{documents.length} document{documents.length!==1?"s":""} au total</p></div>
        <Button icon={<MdRefresh />} variant="outline" onClick={()=>fetchDocuments({limit:100})}>Actualiser</Button>
      </div>
      <div className={styles.filters}>
        <div className={styles.searchWrap}>
          <MdSearch size={18} className={styles.searchIcon} />
          <input type="text" placeholder="Rechercher..." value={search} onChange={e=>setSearch(e.target.value)} />
        </div>
        <div className={styles.filterGroup}>
          <MdFilterList size={18} />
          <select value={statusF} onChange={e=>setStatusF(e.target.value)}>{STATUS_OPTIONS.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <select value={typeF} onChange={e=>setTypeF(e.target.value)}>{TYPE_OPTIONS.map(t=><option key={t} value={t}>{t.toUpperCase()}</option>)}</select>
        </div>
      </div>
      <div className={styles.tableCard}>
        {loading?(
          <div className={styles.loadingList}>{[...Array(5)].map((_,i)=><div key={i} className={"skeleton "+styles.skRow} />)}</div>
        ):filtered.length===0?(
          <div className={styles.empty}><span>📭</span><p>Aucun document trouve</p></div>
        ):(
          <table className={styles.table}>
            <thead><tr><th>Fichier</th><th>Type</th><th>Statut</th><th>Score</th><th>Duree</th><th>Taille</th><th>Date</th></tr></thead>
            <tbody>
              {filtered.map(doc=>(
                <tr key={doc.id}>
                  <td><div className={styles.fileCell}><span className={styles.filename}>{doc.original_filename}</span><span className={styles.hash}>{doc.sha256_hash?.slice(0,16)}...</span></div></td>
                  <td><DocTypeBadge type={doc.document_type} /></td>
                  <td><StatusBadge status={doc.status} /></td>
                  <td className={styles.score}>{formatScore(doc.verification_score)}</td>
                  <td className={styles.mono}>{formatMs(doc.processing_time_ms)}</td>
                  <td className={styles.mono}>{formatSize(doc.file_size)}</td>
                  <td className={styles.date}>{formatDate(doc.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}