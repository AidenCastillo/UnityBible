"use client"

import { auth } from "@/lib/firebase"
import { signOut } from "firebase/auth"
import { useRouter } from "next/navigation"

export default function LogoutButton() {
  const router = useRouter()

  const logout = async () => {
    await signOut(auth)
    router.replace("/login")
  }

  return (
    <button onClick={logout} className="text-red-600">
      Logout
    </button>
  )
}
