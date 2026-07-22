import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { GroupPost } from "@/lib/Types";

export async function GET(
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
	const postsRes = await db.query(
		`SELECT id, group_id, author_id, author_display_name, content, created_at FROM group_posts
         WHERE group_id = $1 ORDER BY created_at DESC`,
		[guid],
	);
	const posts: GroupPost[] = postsRes.rows;
	return NextResponse.json(posts);
}

// /api/groups/${groupId}/posts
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
	const display_name = userRes.rows[0]?.display_name;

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
		[guid, user.id, guid, display_name, content, new Date()],
	);

	const newPost = insertRes.rows[0];

	return NextResponse.json(newPost, { status: 201 });
}
