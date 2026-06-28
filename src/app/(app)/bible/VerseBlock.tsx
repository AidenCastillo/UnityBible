"use client"

import styles from "./VerseBlock.module.css"

export default function VerseBlock({ verse, text, onClick }: { verse: string; text: string; onClick: (verse: number) => void }) {
  return (
    <p className={styles.verse} onClick={() => onClick(Number(verse))}>
      <span className={styles.verseNumber}>{verse}</span>
      {text}
    </p>
  )
}
