import styles from "./Spinner.module.css"
import clsx from "clsx"

export function Spinner({size="md",color="green",className}) {
  return <div className={clsx(styles.spinner,styles[size],styles[color],className)} />
}

export function PageLoader({message="Chargement..."}) {
  return (
    <div className={styles.pageLoader}>
      <div className={styles.loaderInner}>
        <div className={styles.loaderLogo}>SV</div>
        <Spinner size="lg" />
      </div>
      <p className={styles.loaderText}>{message}</p>
    </div>
  )
}