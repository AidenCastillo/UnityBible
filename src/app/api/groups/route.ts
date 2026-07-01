import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"
import { NextResponse } from "next/server"


export async function GET(req: Request) {
    const user = await verifyAuth(req)

    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // if user is apart of any group, return the group details
    // if user is apart of multiple groups, return all
    const groupRes = await db.query(
        `SELECT g.id, g.name, g.code FROM groups g
         JOIN group_members gm ON g.id = gm.group_id
         WHERE gm.user_id = $1`,
        [user.id]
    )

    if (groupRes.rows.length === 0) {
        return NextResponse.json({ error: "No group found" }, { status: 404 })
    }
    return NextResponse.json(groupRes.rows)
}
