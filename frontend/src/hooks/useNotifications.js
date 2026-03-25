import { useEffect, useRef, useState } from "react"
import { useAuthStore } from "../store/authStore"
import { documentService } from "../services/document.service"
import toast from "react-hot-toast"

export function useNotifications() {
  const { isAuthenticated, user } = useAuthStore()
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const lastDocIds = useRef(new Set())
  const lastStatuses = useRef({})
  const intervalRef = useRef(null)

  const addNotification = (notif) => {
    const n = { ...notif, id: Date.now(), read: false, time: new Date() }
    setNotifications(prev => [n, ...prev].slice(0, 20))
    setUnreadCount(c => c + 1)
    return n
  }

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({...n, read: true})))
    setUnreadCount(0)
  }

  const checkDocuments = async () => {
    if (!isAuthenticated) return
    try {
      const docs = await documentService.list({ limit: 20 })

      docs.forEach(doc => {
        const prevStatus = lastStatuses.current[doc.id]
        const currStatus = doc.status

        if (!lastDocIds.current.has(doc.id)) {
          lastDocIds.current.add(doc.id)
          lastStatuses.current[doc.id] = currStatus
          return
        }

        if (prevStatus && prevStatus !== currStatus) {
          lastStatuses.current[doc.id] = currStatus

          const msgs = {
            valide:   { msg: "Document valide avec succes", type: "success", icon: "✅" },
            invalide: { msg: "Document invalide detecte",   type: "error",   icon: "❌" },
            suspect:  { msg: "Anomalie detectee",           type: "warning", icon: "⚠️" },
            erreur:   { msg: "Erreur de traitement",        type: "error",   icon: "🔴" },
          }

          const cfg = msgs[currStatus]
          if (cfg) {
            const notif = addNotification({
              title: cfg.icon + " " + cfg.msg,
              message: doc.original_filename,
              type: cfg.type,
              documentId: doc.id,
            })

            if (cfg.type === "success") {
              toast.success(doc.original_filename + " — " + cfg.msg, { duration: 5000 })
            } else if (cfg.type === "error") {
              toast.error(doc.original_filename + " — " + cfg.msg, { duration: 5000 })
            } else {
              toast(doc.original_filename + " — " + cfg.msg, { duration: 5000, icon: cfg.icon })
            }
          }
        }
      })

    } catch {}
  }

  useEffect(() => {
    if (!isAuthenticated) return
    checkDocuments()
    intervalRef.current = setInterval(checkDocuments, 5000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [isAuthenticated])

  return { notifications, unreadCount, markAllRead }
}