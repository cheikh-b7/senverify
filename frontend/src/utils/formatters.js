export const formatDate = (d) => {
  if (!d) return "-"
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
}
export const formatDateShort = (d) => {
  if (!d) return "-"
  return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
}
export const formatSize = (kb) => {
  if (!kb) return "-"
  if (kb < 1024) return Math.round(kb) + " Ko"
  return (kb / 1024).toFixed(1) + " Mo"
}
export const formatScore = (score) => {
  if (score == null) return "-"
  return Math.round(score * 100) + "%"
}
export const formatMs = (ms) => {
  if (ms == null) return "-"
  if (ms < 1000) return Math.round(ms) + " ms"
  return (ms / 1000).toFixed(1) + " s"
}
export const timeAgo = (d) => {
  if (!d) return "-"
  const diff = Date.now() - new Date(d).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "A l instant"
  if (mins < 60) return mins + " min"
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return hrs + " h"
  return Math.floor(hrs / 24) + " j"
}