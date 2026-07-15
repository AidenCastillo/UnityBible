import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: NextRequest) {
	const auth = await verifyAuth(req);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { searchParams } = new URL(req.url);
	const userID = searchParams.get("user_id");
	if (!userID) {
		return NextResponse.json({ error: "Missing userId" }, { status: 400 });
	}

	const usersRes = await db.query(
		"SELECT id, display_name FROM users WHERE id = $1 ORDER BY display_name",
		[userID],
	);

	if (usersRes.rowCount === 0) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	return NextResponse.json(usersRes.rows[0]);
}
