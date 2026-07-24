import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { GroupPost } from "@/lib/Types";

// GET /api/groups/{group_id}/posts
// Fetch all posts or a specific group.
// Query Parameters:
// - `page`: The page number for pagination (optional).
// - `limit`: The number of posts to return per page (optional).
// - `start_date`: Filter posts sent after this date (optional).
// - `end_date`: Filter posts sent before this date (optional).
// - `sender`: Filter posts sent by a specific user (optional).
export async function GET(
	req: NextRequest,
	context: { params: { group_id: string } },
) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	const { group_id: guid } = await context.params;
	const queryParams = req.nextUrl.searchParams;
	const page = parseInt(queryParams.get("page") || "1");
	const limit = parseInt(queryParams.get("limit") || "10");
	const start_date = queryParams.get("start_date");
	const end_date = queryParams.get("end_date");
	const sender = queryParams.get("sender");

	const groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);
	if (groupRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}
	const postsRes = await db.query(
		`SELECT id, group_id, author_id, author_display_name, content, created_at FROM group_posts
         WHERE group_id = $1 ORDER BY created_at DESC`,
		[guid],
	);
	const posts: GroupPost[] = postsRes.rows;
	return NextResponse.json(posts);
}

// POST /api/groups/{group_id}/posts
// body: { content: string, author_id: string }
export async function POST(
	req: NextRequest,
	context: { params: { group_id: string } },
) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const userRes = await db.query(
		`SELECT display_name FROM users WHERE id = $1`,
		[user.id],
	);
	const author_display_name = userRes.rows[0]?.display_name;

	const { group_id: guid } = await context.params;

	const groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);

	if (groupRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const body = await req.json();
	const content = body.content;

	if (!content || typeof content !== "string") {
		return NextResponse.json({ error: "Invalid content" }, { status: 400 });
	}

	// id, group_id, user_id, author_display_name, content, created_at
	const insertRes = await db.query(
		`INSERT INTO group_posts (id, author_id, group_id, author_display_name, content, created_at)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, group_id, author_id, author_display_name, content, created_at`,
		[
			crypto.randomUUID(),
			user.id,
			guid,
			author_display_name,
			content,
			new Date(),
		],
	);

	const newPost = insertRes.rows[0];

	return NextResponse.json(newPost, { status: 201 });
}

// DELETE /api/groups/{group_id}/posts
// body: { post_id: string }
// Must be the author of the post or an admin of the group to delete a post.
export async function DELETE(
	req: NextRequest,
	context: { params: { group_id: string } },
) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	const groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);

	if (groupRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const body = await req.json();
	const post_id = body.post_id;

	const postRes = await db.query(
		`SELECT author_id FROM group_posts WHERE id = $1 AND group_id = $2`,
		[post_id, guid],
	);

	if (postRes.rows.length === 0) {
		return NextResponse.json({ error: "Post not found" }, { status: 404 });
	}

	const postAuthorId = postRes.rows[0].author_id;

	// Check if the user is the author of the post or an admin of the group
	const userRole = groupRes.rows[0].role;
	if (postAuthorId !== user.id && userRole !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const deleteRes = await db.query(
		`DELETE FROM group_posts WHERE id = $1 AND group_id = $2`,
		[post_id, guid],
	);

	return NextResponse.json({ message: "Post deleted" }, { status: 200 });
}
