"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import styles from "./navigation.module.css"
import NavItem from "./NavItem"

export default function NavBar() {
  const [userId, setUserId] = useState<string | null>(null)

  useEffect(() => {
    async function fetchUserData() {
      const storedUserData = localStorage.getItem("userData")
      if (storedUserData) {
        const userData = JSON.parse(storedUserData)
        setUserId(userData.id)
      }
    }

    fetchUserData()
  }, [])

  return (
    <nav className={styles.nav}>
      <NavItem href="/home" label="Home" icon="🏠" />
      <NavItem href="/bible" label="Bible" icon="📖" />
      <NavItem href="/notes" label="Notes" icon="📝" />
      <NavItem href="/discussion" label="Chat" icon="💬" />
      <NavItem href="/groups" label="Groups" icon="👥" />
      <NavItem href={`/user/${userId}`} label="Profile" icon="👤" />
    </nav>
  )
}
