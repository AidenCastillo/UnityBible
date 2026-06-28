"use client"

import styles from "./navigation.module.css"

export default function FAB({ onClick, icon = "➕" }: { onClick: () => void; icon?: string }) {
  return (
    <button className={styles.fab} onClick={onClick}>
      {icon}
    </button>
  )
}
