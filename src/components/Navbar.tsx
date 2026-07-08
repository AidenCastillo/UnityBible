"use client"

import Link from "next/link"
import styles from "./navigation.module.css"
import NavItem from "./NavItem"

export default function NavBar() {
  return (
    <nav className={styles.nav}>
      <NavItem href="/home" label="Home" icon="🏠" />
      <NavItem href="/bible" label="Bible" icon="📖" />
      <NavItem href="/notes" label="Notes" icon="📝" />
      <NavItem href="/discussion" label="Chat" icon="💬" />
      <NavItem href="/groups" label="Groups" icon="👥" />
      <NavItem href="/profile" label="Profile" icon="👤" />
    </nav>
  )
}
