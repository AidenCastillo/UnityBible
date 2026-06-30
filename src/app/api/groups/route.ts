import { verifyAuth } from "@/lib/auth"
import { db } from "@/lib/db"


export async function GET(req: Request) {
    const user = await verifyAuth(req)

    if (!user) {
        return new Response("Unauthorized", { status: 401 })
    }

    // if user is apart of any group, return the group details
    const groupRes = await db.query(
        `SELECT g.id, g.name, g.code, g.description, g.settings, gm.role
         FROM groups g
         JOIN group_members gm ON g.id = gm.group_id
         WHERE gm.user_id = $1`,
        [user.id]
    )

    if (groupRes.rows.length === 0) {
        return new Response("No group found", { status: 404 })
    }
    return new Response(JSON.stringify(groupRes.rows[0]), { status: 200 })
}
