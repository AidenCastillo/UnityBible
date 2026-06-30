"use client"

import { useState } from "react"
import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import styles from "../../page.module.css"

export default function CreateGroupPage() {
    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [groupCode, setGroupCode] = useState("")
    const [message, setMessage] = useState("")
    const [error, setError] = useState("")

    async function createGroup(e: React.FormEvent) {
        e.preventDefault()
        setMessage("")
        setError("")
        
        const res = await fetch("/api/groups/create", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token")}`
            },
            body: JSON.stringify({ name, description, code: groupCode, createdAt: new Date().toISOString(), settings: {} })
        })

        let data = null

        try {
            data = await res.json()
        } catch {
            setError("Server returned an invalid response.")
            return
        }

        if (!res.ok) {
            setError(data.error || "Failed to create group.")
            return
        }

        setMessage(data.message)

        if (res.ok) {
            // reset form fields
            setName("")
            setDescription("")
            setGroupCode("")

            // redirect to /
            window.location.href = "/"
        }
    }

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Create a Group</h1>
            <p className={styles.subtitle}>Fill out the form below to create a new group.</p>

            <form className={styles.form} onSubmit={createGroup}>
                <input
                    type="text"
                    name="name"
                    placeholder="Group Name"
                    className={styles.input}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <textarea
                    name="description"
                    placeholder="Group Description"
                    className={styles.textarea}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                />
                <input
                    name="code"
                    placeholder="Group Code"
                    className={styles.textarea}
                    value={groupCode}
                    onChange={(e) => setGroupCode(e.target.value)}
                />
                <button type="submit" className={styles.button}>Create Group</button>
            </form>
        </div>
    )
}
