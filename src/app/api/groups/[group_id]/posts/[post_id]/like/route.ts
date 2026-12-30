// /api/groups/[group_id]/posts/[post_id]/like/route.ts
import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { GroupPost, GroupPostLike } from "@/lib/Types";

type RouteContext = {
	params: Promise<{
		group_id: string;
		post_id: string;
	}>;
};

// Return all likes for a specific post
export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, post_id: postId } = await context.params;

	// Fetch likes for the post
	const likesRes = await db.query(
		`SELECT * FROM group_post_likes WHERE post_id = $1 ORDER BY created_at ASC`,
		[postId],
	);

	return NextResponse.json(likesRes.rows, { status: 200 });
}

export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, post_id: postId } = await context.params;

	// Check if the user has already liked the post
	const existingLikeRes = await db.query(
		`SELECT * FROM group_post_likes WHERE post_id = $1 AND user_id = $2`,
		[postId, user.id],
	);

	if (existingLikeRes.rows.length > 0) {
		return NextResponse.json({ error: "Already liked" }, { status: 400 });
	}

	// Create a new like
	const newLikeRes = await db.query(
		`INSERT INTO group_post_likes (id, post_id, user_id, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *`,
		[crypto.randomUUID(), postId, user.id],
	);

	return NextResponse.json(newLikeRes.rows[0], { status: 201 });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, post_id: postId } = await context.params;

	// Check if the like exists
	const existingLikeRes = await db.query(
		`SELECT * FROM group_post_likes WHERE post_id = $1 AND user_id = $2`,
		[postId, user.id],
	);

	if (existingLikeRes.rows.length === 0) {
		return NextResponse.json({ error: "Like not found" }, { status: 404 });
	}

	// Delete the like
	await db.query(
		`DELETE FROM group_post_likes WHERE post_id = $1 AND user_id = $2`,
		[postId, user.id],
	);

	return NextResponse.json({ message: "Like removed" }, { status: 200 });
}
