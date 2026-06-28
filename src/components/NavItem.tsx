"use client"

import Link from "next/link"
import styles from "./navigation.module.css"

export default function NavItem({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <Link href={href} className={styles.navItem}>
      <span className={styles.icon}>{icon}</span>
      <span className={styles.label}>{label}</span>
    </Link>
  )
}
