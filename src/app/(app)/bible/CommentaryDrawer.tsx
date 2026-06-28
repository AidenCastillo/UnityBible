"use client"

import styles from "./CommentaryDrawer.module.css"

export default function CommentaryDrawer({ visible, onClose, entries }: { visible: boolean; onClose: () => void; entries: { startVerse: number; endVerse: number; text: string; author: string }[] }) {
  if (!visible) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.drawer} onClick={e => e.stopPropagation()}>
        <h3 className={styles.title}>Commentary</h3>

        {entries.length === 0 && (
          <p className={styles.noCommentary}>No commentary for this verse.</p>
        )}

        {entries.map((entry, i) => (
          <div key={i} className={styles.entry}>
            <p className={styles.range}>
              Verses {entry.startVerse}–{entry.endVerse}
            </p>
            <p className={styles.text}>{entry.text}</p>
            <p className={styles.author}>— {entry.author}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
