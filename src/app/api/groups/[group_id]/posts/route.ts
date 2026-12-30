import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { GroupPost, RouteContext } from "@/lib/Types";
import { parsePollOptions } from "@/lib/groupPolls";

type GroupPostRow = Omit<GroupPost, "poll"> & {
	poll_question: string | null;
	poll_options_json: string | null;
};

type PollVoteRow = {
	post_id: string;
	user_id: string;
	option_index: number;
};

// GET /api/groups/{group_id}/posts
// Fetch all posts or a specific group.
// Query Parameters:
// - `page`: The page number for pagination (optional).
// - `limit`: The number of posts to return per page (optional).
// - `start_date`: Filter posts sent after this date (optional).
// - `end_date`: Filter posts sent before this date (optional).
// - `sender`: Filter posts sent by a specific user (optional).
export async function GET(req: NextRequest, context: RouteContext) {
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
	const postsRes = await db.query<GroupPostRow>(
		`SELECT id, group_id, author_id, author_display_name, content, created_at,
		        poll_question, poll_options_json FROM group_posts
         WHERE group_id = $1 ORDER BY created_at DESC`,
		[guid],
	);
	const votesRes = await db.query<PollVoteRow>(
		`SELECT post_id, user_id, option_index FROM group_post_poll_votes WHERE group_id = $1`,
		[guid],
	);
	const posts: GroupPost[] = postsRes.rows.map((post) => {
		if (!post.poll_question || post.poll_options_json === null) {
			return { ...post, poll: null };
		}
		const options = parsePollOptions(post.poll_options_json);
		const votes = votesRes.rows.filter((vote) => vote.post_id === post.id);
		return {
			id: post.id,
			group_id: post.group_id,
			author_id: post.author_id,
			author_display_name: post.author_display_name,
			content: post.content,
			created_at: post.created_at,
			poll: {
				question: post.poll_question,
				options: options.map((label, optionIndex) => ({
					label,
					votes: votes.filter((vote) => vote.option_index === optionIndex).length,
				})),
				myVote:
					votes.find((vote) => vote.user_id === user.id)?.option_index ?? null,
			},
		};
	});
	return NextResponse.json(posts);
}

// POST /api/groups/{group_id}/posts
// body: { content: string, poll?: { question: string, options: string[] } }
export async function POST(req: NextRequest, context: RouteContext) {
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

	let body: {
		content?: unknown;
		poll?: unknown;
	};
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return NextResponse.json({ error: "Invalid post body" }, { status: 400 });
	}

	const content = typeof body.content === "string" ? body.content.trim() : "";
	let pollQuestion: string | null = null;
	let pollOptions: string[] | null = null;
	if (body.poll !== undefined && body.poll !== null) {
		if (
			typeof body.poll !== "object" ||
			Array.isArray(body.poll)
		) {
			return NextResponse.json({ error: "Invalid poll" }, { status: 400 });
		}
		const poll = body.poll as { question?: unknown; options?: unknown };
		pollQuestion = typeof poll.question === "string" ? poll.question.trim() : "";
		pollOptions = Array.isArray(poll.options)
			? poll.options.map((option) =>
					typeof option === "string" ? option.trim() : "",
				)
			: [];
		const uniqueOptions = new Set(pollOptions.map((option) => option.toLowerCase()));
		if (
			!pollQuestion ||
			pollQuestion.length > 250 ||
			pollOptions.length < 2 ||
			pollOptions.length > 6 ||
			pollOptions.some((option) => !option || option.length > 120) ||
			uniqueOptions.size !== pollOptions.length
		) {
			return NextResponse.json(
				{ error: "Polls need a question and 2–6 distinct options" },
				{ status: 400 },
			);
		}
	}
	if (!content && !pollQuestion) {
		return NextResponse.json(
			{ error: "Write a post or create a poll" },
			{ status: 400 },
		);
	}
	if (content.length > 5000) {
		return NextResponse.json(
			{ error: "Post text must be 5,000 characters or fewer" },
			{ status: 400 },
		);
	}

	const userRes = await db.query<{ display_name: string }>(
		`SELECT display_name FROM users WHERE id = $1`,
		[user.id],
	);
	const authorDisplayName = userRes.rows[0]?.display_name;
	if (!authorDisplayName) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	const insertRes = await db.query(
		`INSERT INTO group_posts
		 (id, author_id, group_id, author_display_name, content, created_at, poll_question, poll_options_json)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		 RETURNING id, group_id, author_id, author_display_name, content, created_at`,
		[
			crypto.randomUUID(),
			user.id,
			guid,
			authorDisplayName,
			content,
			new Date(),
			pollQuestion,
			pollOptions ? JSON.stringify(pollOptions) : null,
		],
	);

	const insertedPost = insertRes.rows[0];
	if (!insertedPost) {
		throw new Error("Post insert did not return the created post");
	}
	return NextResponse.json(
		{
			...insertedPost,
			poll:
				pollQuestion && pollOptions
					? {
							question: pollQuestion,
							options: pollOptions.map((label) => ({ label, votes: 0 })),
							myVote: null,
						}
					: null,
		},
		{ status: 201 },
	);
}

// DELETE /api/groups/{group_id}/posts
// body: { post_id: string }
// Must be the author of the post or an admin of the group to delete a post.
export async function DELETE(req: NextRequest, context: RouteContext) {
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

	await db.query(
		`DELETE FROM group_posts WHERE id = $1 AND group_id = $2`,
		[post_id, guid],
	);

	return NextResponse.json({ message: "Post deleted" }, { status: 200 });
}
