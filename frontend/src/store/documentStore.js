import { create } from "zustand"
import { documentService } from "../services/document.service"

export const useDocumentStore = create((set) => ({
  documents: [],
  stats: null,
  loading: false,
  uploading: false,
  error: null,
  fetchDocuments: async (params) => {
    set({ loading: true, error: null })
    try {
      const docs = await documentService.list(params)
      set({ documents: docs, loading: false })
    } catch (e) {
      set({ error: e.message, loading: false })
    }
  },
  uploadDocument: async (file, notes) => {
    set({ uploading: true, error: null })
    try {
      const doc = await documentService.upload(file, notes)
      set((s) => ({ documents: [doc, ...s.documents], uploading: false }))
      return doc
    } catch (e) {
      set({ error: e.message, uploading: false })
      throw e
    }
  },
  fetchStats: async () => {
    try {
      const stats = await documentService.getStats()
      set({ stats })
    } catch {}
  },
  clearError: () => set({ error: null }),
}))