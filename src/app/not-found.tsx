import Link from 'next/link'
import styles from './not-found.module.css'

export default function NotFound() {
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Not Found</h2>
      <p className={styles.description}>Could not find requested resource</p>
      <p className={styles.description}>URL may not exist yet</p>
      <Link href="/home" className={styles.link}>
        Return Home
      </Link>
    </div>
  )
}
