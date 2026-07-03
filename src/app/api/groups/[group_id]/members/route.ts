import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { NextRequest, NextResponse } from "next/server"
import { RouteContext } from "@/lib/Types"


export async function GET(req: NextRequest, context: RouteContext) {
    const user = await verifyAuth(req)

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { group_id: guid } = await context.params

    console.log("Fetching group members for user:", user.id, "and group:", guid)

    const membersRes = await db.query(
        `SELECT u.id, u.display_name, u.email, gm.role FROM users u
         JOIN group_members gm ON u.id = gm.user_id
         WHERE gm.group_id = $1`,
        [guid]
    )

    return NextResponse.json(membersRes.rows)
}

export async function POST(req: NextRequest, context: RouteContext) {
    const user = await verifyAuth(req)

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    

    const { group_id: guid } = await context.params

    // check if the user is an admin of the group
    const adminCheckRes = await db.query(
        `SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
        [guid, user.id]
    )

    if (adminCheckRes.rows.length === 0 || adminCheckRes.rows[0].role !== "admin") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { userId, role } = await req.json()

    console.log("Adding user to group:", user.id, "and group:", guid, "with role:", role)

    const insertRes = await db.query(
        `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3) RETURNING *`,
        [guid, userId, role]
    )

    return NextResponse.json(insertRes.rows[0])
}
