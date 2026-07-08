"use client"
import { useState } from "react"
import Link from "next/link"
import styles from "./page.module.css"
import { useRouter } from "next/navigation"


export default function RegisterPage() {
    const [email, setEmail] = useState("")
    const [displayName, setDisplayName] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")

    const router = useRouter()

    const register = async () => {
        if (!email || !displayName || !password || !confirmPassword) {
            alert("Please fill in all fields")
            return
        }

        if (password.length < 6) {
            alert("Password must be at least 6 characters")
            return
        }

        if (password !== confirmPassword) {
            alert("Passwords do not match")
            return
        }
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, displayName, password })
            })

            if (!res.ok) {
                const errorData = await res.json()
                alert(`Registration failed: ${errorData.error}`)
                return
            }
            alert("Registration successful! Please log in.")
            router.push("/login")
        } catch (err) {
            console.error("Registration failed", err)
        }
    }

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Register</h1>
            <p className={styles.subtitle}>Create a new account</p>

            <input
                type="email"
                placeholder="Email"
                className={styles.input}
                value={email}
                onChange={e => setEmail(e.target.value)}
            />
            <input
                type="text"
                placeholder="Display Name"
                className={styles.input}
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
            />
            <input
                type="password"
                placeholder="Password"
                className={styles.input}
                value={password}
                onChange={e => setPassword(e.target.value)}
            />
            <input
                type="password"
                placeholder="Confirm Password"
                className={styles.input}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
            />
            <button className={styles.primaryButton} onClick={register}>
                Register
            </button>

            <p className={styles.footerText}>
                Already have an account? <Link href="/login">Login</Link>
            </p>
        </div>
    )
}
