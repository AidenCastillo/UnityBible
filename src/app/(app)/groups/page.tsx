"use client"
import { useState } from "react"
import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { Group } from "@/lib/Types"
// import styles from "../page.module.css"
import Link from "next/link"

function GroupList() {
    const [groups, setGroups] = useState<Group[]>([])

    useState(() => {
        async function fetchGroups() {
            const res = await fetch("/api/groups", {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`
                }
            })
            if (!res.ok) {
                console.error("Failed to fetch groups")
                return
            }
            const data = await res.json()
            setGroups(data)
        }
        fetchGroups()
    })

    return (
        <div>
            {groups.length === 0 ? (
                <p>You are not a member of any groups.</p>
            ) : (
                <ul style={styles.groupList}>
                    {groups.map((group: Group) => (
                        <li style={styles.groupItem} key={group.id}>
                            <Link href={`/groups/${group.id}`} style={styles.groupName}>
                                {group.name}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default function GroupsPage() {
    const [group, setGroup] = useState(null)
    const [loading, setLoading] = useState(true)

    return (
        <div style={styles.container}>
            <h1 style={styles.title}>Groups</h1>
            <p style={styles.subtitle}>Manage your groups here.</p>
            <div style={styles.groupList}>
                <GroupList />
            </div>
            <div style={styles.cardGrid}>
                <Link href="/groups/create" style={styles.card}>
                    <h3>Create a Group</h3>
                    <p>Start a new group and invite members.</p>
                </Link>
                <Link href="/groups/join" style={styles.card}>
                    <h3>Join a Group</h3>
                    <p>Enter a group code to join an existing group.</p>
                </Link>
            </div>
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
    },
    groupList: {
        marginBottom: "20px"
    },
    groupItem: {
        display: "block",
        padding: "8px 0",
        borderRadius: "4px",
        textDecoration: "none",
        color: "#000",
        background: "#f9f9f9",
        boxShadow: "0 1px 2px rgba(0,0,0,0.05)"
    }
}
