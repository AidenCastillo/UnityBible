import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { json, requireServerAdmin } from "@/app/api/admin/users/route";

export async function GET(req: NextRequest) {
    const authCheck = requireServerAdmin(req);
    if (authCheck) return authCheck;

    const groupsRes = await db.query("SELECT id, name, code, description FROM groups");
    return json({ rows: groupsRes.rows });
}

export async function POST(req: NextRequest) {
    const authCheck = requireServerAdmin(req);
    if (authCheck) return authCheck;

    const { searchParams } = new URL(req.url);
    const groupId = searchParams.get("groupId");
    if (!groupId) {
        return json({ error: "Missing groupId" }, 400);
    }
    if (!groupId || groupId.length > 128) return json({ error: "Invalid groupId" }, 400);

    const groupData = await req.json();
    if (!groupData || typeof groupData !== "object") return json({ error: "Invalid group data" }, 400);

    const updateRes = await db.query(
        "UPDATE groups SET name = $1, code = $2 WHERE id = $3 RETURNING *",
        [groupData.name, groupData.code, groupId]
    );

    return json(updateRes.rows[0], 200);
}
