import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useDocumentStore } from "../store/documentStore"
import { useAuthStore } from "../store/authStore"
import { Button } from "../components/ui/Button"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { formatDate, formatScore, formatMs } from "../utils/formatters"
import { documentService } from "../services/document.service"
import { MdUploadFile, MdCheckCircle, MdCancel, MdWarning, MdHourglassEmpty, MdBarChart, MdArrowForward, MdPictureAsPdf, MdRefresh } from "react-icons/md"
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts"
import toast, { Toaster } from "react-hot-toast"
import styles from "./DashboardPage.module.css"

const COLORS_PIE  = ["#00855A","#ef4444","#f97316","#d4a017","#64748b","#3b82f6"]
const COLORS_BAR  = ["#00855A","#ef4444","#f97316","#d4a017","#64748b","#3b82f6","#a855f7"]

function StatCard({title,value,icon:Icon,color,subtitle}) {
  return (
    <div className={styles.statCard+" "+styles["stat_"+color]}>
      <div className={styles.statTop}><div className={styles.statIcon}><Icon size={20}/></div></div>
      <div className={styles.statValue}>{value??0}</div>
      <div className={styles.statTitle}>{title}</div>
      {subtitle&&<div className={styles.statSub}>{subtitle}</div>}
    </div>
  )
}

export function DashboardPage() {
  const { documents, stats, loading, fetchDocuments, fetchStats } = useDocumentStore()
  const { user } = useAuthStore()
  const [typeStats, setTypeStats] = useState([])
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    fetchDocuments({ limit: 8 })
    fetchStats()
    documentService.getStatsByType().then(setTypeStats).catch(()=>{})
  }, [])

  const statusChartData = [
    { name: "Valides",   value: stats?.valides   || 0 },
    { name: "Invalides", value: stats?.invalides || 0 },
    { name: "Suspects",  value: stats?.suspects  || 0 },
    { name: "En cours",  value: stats?.en_cours  || 0 },
    { name: "En attente",value: stats?.en_attente|| 0 },
  ].filter(d => d.value > 0)

  const typeChartData = typeStats.map(t => ({
    name: t.type.toUpperCase(),
    documents: t.count,
  }))

  const handleExportAll = async () => {
    setExporting(true)
    try {
      await documentService.exportAllPDF()
      toast.success("Rapport global telecharge !")
    } catch { toast.error("Erreur export PDF") }
    finally { setExporting(false) }
  }

  return (
    <div className={styles.page}>
      <Toaster position="top-right" />

      <div className={styles.header}>
        <div>
          <h1>Tableau de bord</h1>
          <p>Bienvenue, <strong>{user?.full_name?.split(" ")[0]}</strong> — vue globale de la plateforme</p>
        </div>
        <div className={styles.headerActions}>
          <Button icon={<MdPictureAsPdf />} variant="outline" loading={exporting} onClick={handleExportAll}>
            Exporter rapport PDF
          </Button>
          <Link to="/verify">
            <Button icon={<MdUploadFile />}>Verifier un document</Button>
          </Link>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatCard title="Total documents" value={stats?.total}      icon={MdBarChart}      color="gray"   />
        <StatCard title="Valides"          value={stats?.valides}    icon={MdCheckCircle}   color="green"  />
        <StatCard title="Invalides"        value={stats?.invalides}  icon={MdCancel}        color="red"    />
        <StatCard title="Suspects"         value={stats?.suspects}   icon={MdWarning}       color="orange" />
        <StatCard title="En cours"         value={stats?.en_cours}   icon={MdHourglassEmpty}color="gold"   />
        <StatCard
          title="Taux de validation"
          value={stats ? stats.taux_validation+"%" : "0%"}
          icon={MdCheckCircle}
          color="green"
          subtitle="documents valides / total"
        />
      </div>

      <div className={styles.chartsRow}>
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h3>Repartition par statut</h3>
          </div>
          {statusChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={statusChartData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({name,percent}) => name+" "+Math.round(percent*100)+"%"} labelLine={false}>
                  {statusChartData.map((_,i) => <Cell key={i} fill={COLORS_PIE[i]} />)}
                </Pie>
                <Tooltip formatter={(v,n) => [v+" documents", n]} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.chartEmpty}>Aucune donnee disponible</div>
          )}
        </div>

        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <h3>Documents par type</h3>
          </div>
          {typeChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={typeChartData} margin={{top:5,right:20,left:0,bottom:5}}>
                <XAxis dataKey="name" tick={{fontSize:11}} />
                <YAxis tick={{fontSize:11}} allowDecimals={false} />
                <Tooltip formatter={(v) => [v+" documents"]} />
                <Bar dataKey="documents" radius={[4,4,0,0]}>
                  {typeChartData.map((_,i) => <Cell key={i} fill={COLORS_BAR[i % COLORS_BAR.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.chartEmpty}>Aucune donnee disponible</div>
          )}
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h3>Activite recente</h3>
          <Link to="/history" className={styles.viewAll}>Voir tout <MdArrowForward size={14}/></Link>
        </div>
        <div className={styles.tableCard}>
          {loading ? (
            <div className={styles.loadingList}>{[...Array(4)].map((_,i)=><div key={i} className={"skeleton "+styles.skRow}/>)}</div>
          ) : documents.length===0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>📂</span>
              <p>Aucun document verifie</p>
              <Link to="/verify"><Button size="sm" variant="secondary">Verifier mon premier document</Button></Link>
            </div>
          ) : (
            <table className={styles.table}>
              <thead><tr><th>Fichier</th><th>Type</th><th>Statut</th><th>Score</th><th>Duree</th><th>Date</th></tr></thead>
              <tbody>
                {documents.map(doc=>(
                  <tr key={doc.id}>
                    <td><span className={styles.filename}>{doc.original_filename}</span></td>
                    <td><DocTypeBadge type={doc.document_type}/></td>
                    <td><StatusBadge status={doc.status}/></td>
                    <td className={styles.score}>{formatScore(doc.verification_score)}</td>
                    <td className={styles.mono}>{formatMs(doc.processing_time_ms)}</td>
                    <td className={styles.date}>{formatDate(doc.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}