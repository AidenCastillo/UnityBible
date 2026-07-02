import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"

export async function fetchGroup(guid: string, token: string) {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL}/api/groups/${guid}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })

    if (!res.ok) {
        console.error("Failed to fetch group")
        return null
    }

    const data = await res.json()
    return data
}
