import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import jwt from "jsonwebtoken";
import { verifyAuth } from "@/lib/auth";

export async function GET(req: Request) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	// Get user details
	const userRes = await db.query(
		`SELECT id, email, display_name, role, church_name FROM users WHERE id = $1 LIMIT 1`,
		[user.id],
	);

	if (userRes.rows.length === 0) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	const groupRes = await db.query(
		`SELECT g.id, g.name, g.code, g.description, g.settings, gm.role
      FROM groups g
      JOIN group_members gm ON g.id = gm.group_id
      WHERE gm.user_id = $1`,
		[user.id],
	);

	if (groupRes.rows.length === 0) {
		return NextResponse.json({ ...userRes.rows[0], group: null });
	}

	return NextResponse.json({ ...userRes.rows[0], group: groupRes.rows[0] });
}
