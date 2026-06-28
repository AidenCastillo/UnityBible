"use client"

import styles from "./commentary.module.css"

type Commentary = {
    author: string;
    verse: string;
    text: string;
};

export default function CommentaryPanel({ commentary }: { commentary: Commentary[] }) {
  return (
    <div className={styles.commentaryPanel}>
      <h3 className={styles.commentaryTitle}>Commentary</h3>

      {commentary && commentary.length > 0 ? (
        commentary.map((item, i) => (
          <div key={i}>
            <p className={styles.commentaryVerse}>{item.verse}</p>
            <p className={styles.commentaryText}>{item.text}</p>
            <p className={styles.commentaryAuthor}>{item.author}</p>
          </div>
        ))
      ) : (
        <p className={styles.noCommentary}>No commentary available.</p>
      )}
    </div>
  )
}
