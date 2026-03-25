import api from "./api"

export const documentService = {
  async upload(file, notes = "") {
    const form = new FormData()
    form.append("file", file)
    if (notes) form.append("notes", notes)
    const { data } = await api.post("/documents/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    return data
  },

  async list(params = {}) {
    const { data } = await api.get("/documents/", { params })
    return data
  },

  async get(id) {
    const { data } = await api.get("/documents/" + id)
    return data
  },

  async delete(id) {
    await api.delete("/documents/" + id)
  },

  async getStats() {
    const { data } = await api.get("/reports/stats")
    return data
  },

  async getStatsByType() {
    const { data } = await api.get("/reports/stats/by-type")
    return data
  },

  async exportPDF(documentId) {
    const token = localStorage.getItem("access_token")
    const response = await fetch("/api/v1/reports/export/pdf/" + documentId, {
      headers: { Authorization: "Bearer " + token }
    })
    if (!response.ok) throw new Error("Erreur export PDF")
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "rapport_" + documentId.slice(0,8) + ".pdf"
    a.click()
    URL.revokeObjectURL(url)
  },

  async exportAllPDF() {
    const token = localStorage.getItem("access_token")
    const response = await fetch("/api/v1/reports/export/all-pdf", {
      headers: { Authorization: "Bearer " + token }
    })
    if (!response.ok) throw new Error("Erreur export PDF global")
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "rapport_global.pdf"
    a.click()
    URL.revokeObjectURL(url)
  },
}