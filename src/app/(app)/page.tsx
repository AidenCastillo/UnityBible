"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import LogoutButton from "@/components/LogoutButton"
import { Group } from "../../lib/Types"

export default function HomePage() {
  const [user, setUser] = useState(null)
  const [group, setGroup] = useState<Group | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadUser() {
      const token = localStorage.getItem("token")
      if (!token) {
        window.location.href = "/login"
        return
      }

      const res = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      if (!res.ok) {
        localStorage.removeItem("token")
        window.location.href = "/login"
        return
      }

      const data = await res.json()
      setUser(data)

      setGroup(data.group)
      localStorage.setItem("userData", JSON.stringify(data))
      setLoading(false)
    }

    loadUser()
  }, [])

  if (loading) return <p>Loading...</p>

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Welcome back</h1>

      {group ? (
        <>
          <p style={styles.subtitle}>You’re in the group:</p>
          <h2 style={styles.groupName}>{group.name}</h2>

          <div style={styles.cardGrid}>
            <Link href="/bible" style={styles.card}>
              <h3>Bible</h3>
              <p>Read offline anytime</p>
            </Link>

            <Link href="/notes" style={styles.card}>
              <h3>Notes</h3>
              <p>Share thoughts with your group</p>
            </Link>

            <Link href="/prayers" style={styles.card}>
              <h3>Prayers</h3>
              <p>Pray together</p>
            </Link>

            <Link href="/discussion" style={styles.card}>
              <h3>Discussion</h3>
              <p>Group conversations</p>
            </Link>

            <Link href="/verses" style={styles.card}>
              <h3>Verse Links</h3>
              <p>Cross‑reference scripture</p>
            </Link>
          </div>
        </>
      ) : (
        <div>
          <p style={styles.noGroup}>You haven’t joined a group yet.</p>
          <Link href="/groups/join" style={styles.card}>
            <h3>Join a Group</h3>
            <p>Enter a group code to join</p>
          </Link>
        </div>
      )}

      <LogoutButton />
    </div>
  )
}

const styles = {
  container: {
    padding: "20px",
    maxWidth: "600px",
    margin: "0 auto",
    fontFamily: "system-ui, sans-serif"
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    marginBottom: "10px"
  },
  subtitle: {
    fontSize: "16px",
    color: "#555",
    marginBottom: "4px"
  },
  groupName: {
    fontSize: "22px",
    fontWeight: "600",
    marginBottom: "20px"
  },
  cardGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "12px"
  },
  card: {
    display: "block",
    padding: "16px",
    borderRadius: "10px",
    background: "#f4f4f4",
    textDecoration: "none",
    color: "#000",
    boxShadow: "0 2px 4px rgba(0,0,0,0.1)"
  },
  noGroup: {
    marginTop: "20px",
    color: "#777"
  }
}
