// /api/groups/[group_id]/prayers/[prayer_id]/comment/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Prayer, PrayerComment } from "@/lib/Types";

export type RouteContext = {
	params: Promise<{
		group_id: string;
		prayer_id: string;
	}>;
};

export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, prayer_id: prayerId } = await context.params;

	// Fetch comments for the prayer

	const commentsRes = await db.query(
		`SELECT * FROM prayer_comments WHERE prayer_id = $1 ORDER BY created_at ASC`,
		[prayerId],
	);

	return NextResponse.json(commentsRes.rows, { status: 200 });
}

export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, prayer_id: prayerId } = await context.params;

	const body = await req.json();
	const { content, author_display_name } = body;

	// Create a new comment
	const newCommentRes = await db.query(
		`INSERT INTO prayer_comments (id, prayer_id, author_id, author_display_name, content, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING *`,
		[crypto.randomUUID(), prayerId, user.id, author_display_name, content],
	);

	return NextResponse.json(newCommentRes.rows[0], { status: 201 });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, prayer_id: prayerId } = await context.params;

	const body = await req.json();
	const { comment_id } = body;

	// Check if the comment exists and belongs to the user
	const existingCommentRes = await db.query(
		`SELECT * FROM prayer_comments WHERE id = $1 AND author_id = $2`,
		[comment_id, user.id],
	);

	if (existingCommentRes.rows.length === 0) {
		return NextResponse.json(
			{ error: "Comment not found or not authorized" },
			{ status: 404 },
		);
	}

	// Delete the comment
	await db.query(`DELETE FROM prayer_comments WHERE id = $1`, [comment_id]);

	return NextResponse.json(
		{ message: "Comment deleted successfully" },
		{ status: 200 },
	);
}
