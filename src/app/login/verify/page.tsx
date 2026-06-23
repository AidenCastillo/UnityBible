"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { auth } from "@/lib/firebase"
import { isSignInWithEmailLink, signInWithEmailLink } from "firebase/auth"
import styles from "./page.module.css"

export default function VerifyPage() {
  const router = useRouter()

  useEffect(() => {
    const url = window.location.href

    if (isSignInWithEmailLink(auth, url)) {
      let email = window.localStorage.getItem("emailForSignIn")

      if (!email) {
        email = window.prompt("Confirm your email")
      }

      signInWithEmailLink(auth, email!, url).then(() => {
        window.localStorage.removeItem("emailForSignIn")
        router.replace("/")
      })
    }
  }, [router])

  return (
    <div className={styles.page}>
      <p>Verifying your login…</p>
    </div>
  )
}
