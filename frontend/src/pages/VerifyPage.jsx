import { useState, useCallback } from "react"
import { useDocumentStore } from "../store/documentStore"
import { documentService } from "../services/document.service"
import { Button } from "../components/ui/Button"
import { StatusBadge, DocTypeBadge } from "../components/ui/Badge"
import { formatDate, formatScore, formatMs, formatSize } from "../utils/formatters"
import { useDropzone } from "react-dropzone"
import toast, { Toaster } from "react-hot-toast"
import { MAX_FILE_SIZE } from "../utils/constants"
import { MdCloudUpload, MdInsertDriveFile, MdClose, MdCheckCircle, MdCancel, MdWarning, MdHourglassEmpty, MdShield } from "react-icons/md"
import styles from "./VerifyPage.module.css"
import clsx from "clsx"

function UploadZone({onUpload,uploading}) {
  const [file,setFile]=useState(null)
  const [notes,setNotes]=useState("")
  const [error,setError]=useState(null)
  const onDrop=useCallback((accepted,rejected)=>{
    setError(null)
    if(rejected.length>0){setError("Format ou taille invalide");return}
    if(accepted[0])setFile(accepted[0])
  },[])
  const {getRootProps,getInputProps,isDragActive}=useDropzone({onDrop,multiple:false,maxSize:MAX_FILE_SIZE,accept:{"image/*":[".jpg",".jpeg",".png",".webp"],"application/pdf":[".pdf"]}})
  const handleSubmit=async()=>{ if(!file)return; await onUpload(file,notes); setFile(null);setNotes("") }
  return (
    <div className={styles.uploadContainer}>
      {!file?(
        <div {...getRootProps()} className={clsx(styles.dropzone,isDragActive&&styles.dragActive,error&&styles.dropzoneError)}>
          <input {...getInputProps()} />
          <div className={styles.dropzoneContent}>
            <div className={styles.uploadIconWrap}><MdCloudUpload size={36} /></div>
            <h3>{isDragActive?"Deposez ici...":"Glissez-deposez votre document"}</h3>
            <p>ou <strong>cliquez pour choisir</strong></p>
            <div className={styles.formats}>{["JPG","PNG","WebP","PDF"].map(f=><span key={f}>{f}</span>)}<span className={styles.maxSize}>Max 10 Mo</span></div>
          </div>
        </div>
      ):(
        <div className={styles.filePreview}>
          <div className={styles.fileIcon}><MdInsertDriveFile size={24} /></div>
          <div className={styles.fileInfo}>
            <span className={styles.fileName}>{file.name}</span>
            <span className={styles.fileSize}>{formatSize(file.size/1024)}</span>
          </div>
          <button className={styles.removeFile} onClick={()=>setFile(null)}><MdClose size={18} /></button>
        </div>
      )}
      {error&&<p className={styles.errorMsg}>{error}</p>}
      {file&&<textarea className={styles.notes} placeholder="Notes optionnelles..." value={notes} onChange={e=>setNotes(e.target.value)} rows={2} />}
      <Button onClick={handleSubmit} disabled={!file} loading={uploading} fullWidth size="lg" icon={<MdCloudUpload />}>{uploading?"Analyse...":"Lancer la verification"}</Button>
    </div>
  )
}

function ResultCard({doc}) {
  if(!doc)return null
  const configs={valide:{icon:MdCheckCircle,color:"green",msg:"Document valide"},invalide:{icon:MdCancel,color:"red",msg:"Document invalide"},suspect:{icon:MdWarning,color:"orange",msg:"Anomalies detectees"},en_cours:{icon:MdHourglassEmpty,color:"gold",msg:"Analyse en cours..."},en_attente:{icon:MdHourglassEmpty,color:"gold",msg:"En attente..."},erreur:{icon:MdCancel,color:"red",msg:"Erreur traitement"}}
  const cfg=configs[doc.status]||configs.en_attente
  const Icon=cfg.icon
  return (
    <div className={clsx(styles.resultCard,styles["result_"+cfg.color])}>
      <div className={styles.resultHeader}>
        <div className={clsx(styles.resultIcon,styles["icon_"+cfg.color])}><Icon size={26} /></div>
        <div className={styles.resultTitle}><h3>{cfg.msg}</h3><p>{doc.original_filename}</p></div>
        <div className={styles.resultBadges}><DocTypeBadge type={doc.document_type} /><StatusBadge status={doc.status} /></div>
      </div>
      <div className={styles.resultMetrics}>
        {[{label:"Score",value:formatScore(doc.verification_score)},{label:"Duree",value:formatMs(doc.processing_time_ms)},{label:"Confiance IA",value:formatScore(doc.classification_confidence)}].map(m=>(
          <div key={m.label} className={styles.metric}><span className={styles.metricLabel}>{m.label}</span><span className={styles.metricValue}>{m.value}</span></div>
        ))}
      </div>
      {doc.extracted_data&&Object.keys(doc.extracted_data).length>0&&(
        <div className={styles.resultSection}>
          <h4>Donnees extraites</h4>
          <div className={styles.dataGrid}>{Object.entries(doc.extracted_data).map(([k,v])=>(
            <div key={k} className={styles.dataItem}><span className={styles.dataKey}>{k}</span><span className={styles.dataVal}>{String(v)}</span></div>
          ))}</div>
        </div>
      )}
      {doc.anomalies?.length>0&&(
        <div className={styles.resultSection}>
          <h4 className={styles.anomalyTitle}>Anomalies</h4>
          <ul className={styles.anomalyList}>{doc.anomalies.map((a,i)=><li key={i}>{a}</li>)}</ul>
        </div>
      )}
      {doc.sha256_hash&&<div className={styles.hashRow}><MdShield size={13} /><span>SHA-256:</span><code>{doc.sha256_hash}</code></div>}
      <div className={styles.resultFooter}>Analyse le {formatDate(doc.created_at)}</div>
    </div>
  )
}

export function VerifyPage() {
  const {uploading,uploadDocument}=useDocumentStore()
  const [result,setResult]=useState(null)
  const [polling,setPolling]=useState(false)
  const handleUpload=async(file,notes)=>{
    const toastId=toast.loading("Envoi...")
    try {
      const doc=await uploadDocument(file,notes)
      toast.success("Document soumis !",{id:toastId})
      setResult(doc)
      if(doc?.id){
        setPolling(true)
        let attempts=0
        const iv=setInterval(async()=>{
          attempts++
          try {
            const updated=await documentService.get(doc.id)
            setResult(updated)
            if(!["en_attente","en_cours"].includes(updated.status)||attempts>15){clearInterval(iv);setPolling(false)}
          } catch{clearInterval(iv);setPolling(false)}
        },2000)
      }
    } catch(err){toast.error(err.response?.data?.detail||"Erreur",{id:toastId})}
  }
  return (
    <div className={styles.page}>
      <Toaster position="top-right" />
      <div className={styles.header}><h1>Verifier un document</h1><p>Analyse automatique par intelligence artificielle</p></div>
      <div className={styles.layout}>
        <div className={styles.leftCol}>
          <div className={styles.card}><h3 className={styles.cardTitle}>Soumettre un document</h3><UploadZone onUpload={handleUpload} uploading={uploading} /></div>
          <div className={styles.card}>
            <h3 className={styles.cardTitle}>Documents supportes</h3>
            <div className={styles.docTypes}>
              {[{emoji:"🪪",name:"CNI",desc:"Carte Nationale"},{emoji:"📘",name:"Passeport",desc:"Passeport biometrique"},{emoji:"🔢",name:"NINA",desc:"Identification Nationale"},{emoji:"⚡",name:"SENELEC",desc:"Facture electricite"},{emoji:"💧",name:"SONES",desc:"Facture eau"},{emoji:"📄",name:"Attestation",desc:"Attestations diverses"}].map(d=>(
                <div key={d.name} className={styles.docType}><span>{d.emoji}</span><div><strong>{d.name}</strong><p>{d.desc}</p></div></div>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.rightCol}>
          {result?(
            <div>
              {polling&&<div className={styles.pollingBar}><div className={styles.pollingDot} />Analyse en cours...</div>}
              <ResultCard doc={result} />
            </div>
          ):(
            <div className={styles.placeholder}>
              <div className={styles.placeholderIcon}>🔍</div>
              <h3>Aucun resultat</h3>
              <p>Soumettez un document pour voir le resultat ici</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}