import clsx from "clsx"
import styles from "./Button.module.css"

export function Button({children,variant="primary",size="md",loading,disabled,className,icon,fullWidth,...props}) {
  return (
    <button className={clsx(styles.btn,styles[variant],styles[size],fullWidth&&styles.full,className)} disabled={disabled||loading} {...props}>
      {loading && <span className={styles.spinner} />}
      {icon && !loading && <span className={styles.icon}>{icon}</span>}
      <span>{children}</span>
    </button>
  )
}