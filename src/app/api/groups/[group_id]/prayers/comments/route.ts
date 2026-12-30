import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Prayer, PrayerLike } from "@/lib/Types";

type RouteContext = {
	params: Promise<{
		group_id: string;
	}>;
};

export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;

	// Fetch comments for all prayers in the group
	const commentsRes = await db.query(
		`SELECT * FROM prayer_comments WHERE prayer_id IN (SELECT id FROM prayers WHERE group_id = $1) ORDER BY created_at ASC`,
		[groupId],
	);

	return NextResponse.json(commentsRes.rows, { status: 200 });
}
