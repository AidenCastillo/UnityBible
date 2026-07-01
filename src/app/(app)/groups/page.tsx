"use client"
import { useState } from "react"
import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import styles from "../page.module.css"

export default function GroupsPage() {
    const [group, setGroup] = useState(null)
    const [loading, setLoading] = useState(true)

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Groups</h1>
            <p className={styles.subtitle}>Manage your groups here.</p>
        </div>
    )
}
