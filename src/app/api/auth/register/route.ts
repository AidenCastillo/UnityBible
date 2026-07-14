import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import bcrypt from "bcrypt"
import { randomUUID } from "crypto"

export async function POST(req: Request) {
  try {
    const { email, password, display_name } = await req.json()

    // Validate input
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password required" }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "Password too short" }, { status: 400 })
    }

    // Check if user exists
    const existing = await db.query(
      `SELECT id FROM users WHERE email = $1`,
      [email]
    )

    if (existing.rows.length > 0) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 })
    }

    // Hash password
    const hash = await bcrypt.hash(password, 10)
    const id = randomUUID()

    // Insert user
    await db.query(
      `INSERT INTO users (id, email, password_hash, display_name, role)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, email, hash, display_name, "member"]
    )

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("Register error:", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
