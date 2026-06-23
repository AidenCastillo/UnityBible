"use client"

import { useEffect, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { useRouter } from "next/navigation"
import { auth } from "@/lib/firebase"

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, user => {
      if (!user) {
        router.replace("/login")
      } else {
        setLoading(false)
      }
    })

    return () => unsub()
  }, [router])

  if (loading) return null

  return <>{children}</>
}
