"use client"

import styles from "./CommentaryDrawer.module.css"
import CommentBox from "./CommentBox"
import { useEffect, useState } from "react"

type CommentaryEntry = {
  startVerse: number;
  endVerse: number;
  text: string;
  author: string;
};

export default function CommentaryDrawer({
  visible,
  onClose,
  book,
  chapter,
  verse,
  group_id
}: {
  visible: boolean;
  onClose: () => void;
  book: string;
  chapter: number;
  verse: number;
  group_id: string;
}) {

  const [entries, setEntries] = useState<CommentaryEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !group_id) return;

    async function load() {
      setLoading(true);

      const url = `/api/groups/${group_id}/commentary?book=${book}&chapter=${chapter}&verse=${verse}`;
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      });

      if (res.ok) {
        const data = await res.json();
        setEntries(data);
      }

      setLoading(false);
    }

    load();
  }, [visible, group_id, book, chapter, verse]);

  async function handleSubmit(text: string) {
    const url = `/api/groups/${group_id}/commentary?book=${book}&chapter=${chapter}&verse=${verse}`;

    await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`
      },
      body: JSON.stringify({
        text,
        startVerse: verse,
        endVerse: verse
      })
    });

    // Refresh commentary
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      }
    });

    if (res.ok) {
      const updated = await res.json();
      setEntries(updated);
    }
  }

  if (!visible) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.drawer} onClick={(e) => e.stopPropagation()}>
        <h3 className={styles.title}>Commentary</h3>

        {loading && <p>Loading commentary…</p>}

        {!loading && entries.length === 0 && (
          <p className={styles.noCommentary}>No commentary for this verse.</p>
        )}

        {!loading && entries.map((entry, i) => (
          <div key={i} className={styles.entry}>
            <p className={styles.range}>
              Verses {entry.startVerse}–{entry.endVerse}
            </p>
            <p className={styles.text}>{entry.text}</p>
            <p className={styles.author}>— {entry.author}</p>
          </div>
        ))}

        <CommentBox onSubmit={handleSubmit} />
      </div>
    </div>
  );
}
