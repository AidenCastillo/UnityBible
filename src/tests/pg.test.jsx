// Test /api/ hooks and endpoints

import { NextResponse } from "next/server"
import { db } from "../lib/db"
import jwt from "jsonwebtoken"
import { verifyAuth } from "../lib/auth"

// Test create user endpoint
describe("POST /api/auth/register", () => {
  it("should create a new user", async () => {
    const res = await fetch("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "test@example.com",
        password: "password123",
        display_name: "Test User",
      })
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data).toHaveProperty("id")
    expect(data).toHaveProperty("email", "test@example.com")
  })
})

describe("POST /api/auth/login", () => {
  it("should log in a user and return a JWT token", async () => {
    const res = await fetch("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            email: "test@example.com",
            password: "password123"
        })
    })

    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data).toHaveProperty("token")
  })
})
