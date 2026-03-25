import clsx from "clsx"
import { STATUS, DOC_TYPES } from "../../utils/constants"

export function Badge({children,color="gray",className}) {
  return <span className={clsx("badge","badge-"+color,className)}>{children}</span>
}

export function StatusBadge({status}) {
  const s = STATUS[status] || {label:status,color:"gray"}
  return <span className={clsx("badge","badge-"+s.color)}>{s.label}</span>
}

export function DocTypeBadge({type}) {
  const t = DOC_TYPES[type] || {label:type,color:"gray"}
  return <span className={clsx("badge","badge-"+t.color)}>{t.label}</span>
}