"use client"

import styles from "./VerseBlock.module.css"

export default function VerseBlock({ verse, text }: { verse: string; text: string }) {
  return (
    <p className={styles.verse}>
      <span className={styles.verseNumber}>{verse}</span>
      {text}
    </p>
  )
}
