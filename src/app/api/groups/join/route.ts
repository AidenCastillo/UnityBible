import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import jwt from "jsonwebtoken"

export async function POST(req: Request) {
  const auth = req.headers.get("Authorization")
  const token = auth.replace("Bearer ", "")
  const user = jwt.verify(token, process.env.JWT_SECRET!)

  const { groupCode } = await req.json()

  // Check group exists
  const groupRes = await db.query(
    `SELECT id FROM groups WHERE code = $1 LIMIT 1`,
    [groupCode]
  )

  if (groupRes.rows.length === 0) {
    return NextResponse.json({ error: "Group not found" }, { status: 404 })
  }

  const groupId = groupRes.rows[0].id

  // Insert join request
  await db.query(
    `INSERT INTO group_join_requests (user_id, group_id, status)
     VALUES ($1, $2, 'pending')
     ON CONFLICT DO NOTHING`,
    [user.id, groupId]
  )

  return NextResponse.json({ message: "Join request sent!" })
}
