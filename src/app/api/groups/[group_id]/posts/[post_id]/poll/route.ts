import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyAuth } from "@/lib/auth";
import { parsePollOptions } from "@/lib/groupPolls";

type PollRouteContext = {
	params: Promise<{ group_id: string; post_id: string }>;
};

export async function POST(req: NextRequest, context: PollRouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId, post_id: postId } = await context.params;
	const memberResult = await db.query(
		`SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);
	if (memberResult.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	let body: { optionIndex?: unknown };
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}
	if (
		typeof body !== "object" ||
		body === null ||
		Array.isArray(body) ||
		typeof body.optionIndex !== "number" ||
		!Number.isInteger(body.optionIndex) ||
		body.optionIndex < 0
	) {
		return NextResponse.json({ error: "Invalid poll option" }, { status: 400 });
	}

	const postResult = await db.query<{
		poll_question: string | null;
		poll_options_json: string | null;
	}>(
		`SELECT poll_question, poll_options_json FROM group_posts WHERE id = $1 AND group_id = $2`,
		[postId, groupId],
	);
	const post = postResult.rows[0];
	if (!post) {
		return NextResponse.json({ error: "Post not found" }, { status: 404 });
	}
	if (!post.poll_question || post.poll_options_json === null) {
		return NextResponse.json({ error: "Post has no poll" }, { status: 400 });
	}
	const options = parsePollOptions(post.poll_options_json);
	if (
		options.length < 2 ||
		options.length > 6 ||
		body.optionIndex >= options.length
	) {
		return NextResponse.json({ error: "Poll option not found" }, { status: 400 });
	}

	const existingVote = await db.query<{ id: string }>(
		`SELECT id FROM group_post_poll_votes WHERE post_id = $1 AND user_id = $2`,
		[postId, user.id],
	);
	if (existingVote.rows[0]) {
		await db.query(
			`UPDATE group_post_poll_votes SET option_index = $1 WHERE id = $2`,
			[body.optionIndex, existingVote.rows[0].id],
		);
	} else {
		await db.query(
			`INSERT INTO group_post_poll_votes
			 (id, group_id, post_id, user_id, option_index, created_at)
			 VALUES ($1, $2, $3, $4, $5, $6)`,
			[
				crypto.randomUUID(),
				groupId,
				postId,
				user.id,
				body.optionIndex,
				new Date(),
			],
		);
	}

	return NextResponse.json({ postId, optionIndex: body.optionIndex });
}
