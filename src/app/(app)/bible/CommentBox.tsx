"use client"

import { useState } from "react"
import styles from "./comments.module.css"

export default function CommentBox({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState("")

  return (
    <div>
      <textarea
        className={styles.commentInput}
        placeholder="Write a comment..."
        value={text}
        onChange={e => setText(e.target.value)}
      />

      <button
        className={styles.commentButton}
        onClick={() => {
          onSubmit(text)
          setText("")
        }}
      >
        Post Comment
      </button>
    </div>
  )
}
