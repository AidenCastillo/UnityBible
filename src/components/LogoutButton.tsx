"use client"

import { useRouter } from "next/navigation"

export default function LogoutButton() {
  const router = useRouter()

  const logout = async () => {
    localStorage.removeItem("token")
    router.replace("/login")
  }

  return (
    <button onClick={logout} className="text-red-600">
      Logout
    </button>
  )
}
