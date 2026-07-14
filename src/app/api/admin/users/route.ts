import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function requireServerAdmin(req: NextRequest): NextResponse | null {
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

  const token = auth.slice("Bearer ".length);
  const adminToken = process.env.SERVER_ADMIN_TOKEN;
  if (!adminToken) return json({ error: "Server misconfigured" }, 500);

  if (token !== adminToken) return json({ error: "Forbidden" }, 403);
  return null;
}

export async function GET(req: NextRequest) {
    const authCheck = requireServerAdmin(req);
    if (authCheck) return authCheck;

    const { searchParams } = new URL(req.url);
    const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 50), 1), 200);
    const offset = Math.max(Number(searchParams.get("offset") ?? 0), 0);

    const usersRes = await db.query("SELECT id, display_name, email, role FROM users ORDER BY display_name LIMIT $1 OFFSET $2", [limit, offset]);
    return json({ rows: usersRes.rows, limit, offset });
}

export async function POST(req: NextRequest) {
    const authCheck = requireServerAdmin(req);
    if (authCheck) return authCheck;

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    if (!userId) {
        return json({ error: "Missing userId" }, 400);
    }
    if (!userId || userId.length > 128) return json({ error: "Invalid userId" }, 400);

    const userData = await req.json();
    if (!userData || typeof userData !== "object") return json({ error: "Invalid user data" }, 400);

    const updateRes = await db.query(
        "UPDATE users SET display_name = $1, email = $2, role = $3 WHERE id = $4 RETURNING *",
        [userData.display_name, userData.email, userData.role, userId]
    );
    if (updateRes.rowCount === 0) return json({ error: "User not found" }, 404);

    return json(updateRes.rows[0], 200);
}
