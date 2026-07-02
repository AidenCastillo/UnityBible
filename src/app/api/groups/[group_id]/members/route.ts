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
