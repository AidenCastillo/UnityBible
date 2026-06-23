"use client"

import { useState } from "react"
import { sendSignInLinkToEmail } from "firebase/auth"
import { auth } from "@/lib/firebase"
import styles from "./page.module.css"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [sent, setSent] = useState(false)

  const sendLink = async () => {
    const actionCodeSettings = {
      url: `${window.location.origin}/login/verify`,
      handleCodeInApp: true
    }

    await sendSignInLinkToEmail(auth, email, actionCodeSettings)
    window.localStorage.setItem("emailForSignIn", email)
    setSent(true)
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Sign In</h1>

      {!sent ? (
        <>
          <input
            type="email"
            placeholder="Email"
            className={styles.input}
            value={email}
            onChange={e => setEmail(e.target.value)}
          />

          <button
            onClick={sendLink}
            className={styles.button}
          >
            Send Login Link
          </button>
        </>
      ) : (
        <p className={styles.success}>
          A login link has been sent to your email.
        </p>
      )}
    </div>
  )
}
