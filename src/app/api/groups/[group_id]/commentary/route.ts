import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { RouteContext } from "@/lib/Types";
import { verifyAuth } from "@/lib/auth";

type CommentaryRow = {
	id: string;
	book: string;
	chapter: number;
	start_verse: number;
	end_verse: number;
	text: string;
	user_id: string;
	created_at: string;
};

const MAX_VERSE_NUMBER = 200;

async function getGroupRole(userId: string, groupId: string) {
	const result = await db.query(
		`SELECT role FROM group_members WHERE user_id = $1 AND group_id = $2`,
		[userId, groupId],
	);
	return (result.rows[0]?.role as string | undefined) || null;
}

async function isGroupMember(userId: string, groupId: string) {
	return (await getGroupRole(userId, groupId)) !== null;
}

export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;
	const { searchParams } = req.nextUrl;
	const book = searchParams.get("book")?.trim();
	const chapter = Number(searchParams.get("chapter"));
	const requestedVerse = searchParams.has("verse")
		? Number(searchParams.get("verse"))
		: null;

	if (
		!book ||
		!Number.isInteger(chapter) ||
		chapter < 1 ||
		(requestedVerse !== null &&
			(!Number.isInteger(requestedVerse) || requestedVerse < 1))
	) {
		return NextResponse.json({ error: "Invalid Bible passage" }, { status: 400 });
	}

	const memberRole = await getGroupRole(user.id, groupId);
	if (!memberRole) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const result = await db.query<CommentaryRow>(
		`SELECT id, book, chapter, start_verse, end_verse, text, user_id, created_at
		 FROM commentary
		 WHERE group_id = $1 AND book = $2 AND chapter = $3
		 ORDER BY start_verse`,
		[groupId, book, chapter],
	);
	const rows = result.rows
		.filter(
			(entry) =>
				requestedVerse === null ||
				(entry.start_verse <= requestedVerse &&
					entry.end_verse >= requestedVerse),
		);
	const authors = new Map(
		await Promise.all(
			[...new Set(rows.map((entry) => entry.user_id))].map(async (userId) => {
				const authorResult = await db.query<{ display_name: string }>(
					`SELECT display_name FROM users WHERE id = $1`,
					[userId],
				);
				return [userId, authorResult.rows[0]?.display_name || "Group member"] as const;
			}),
		),
	);
	const entries = rows.map((entry) => ({
			id: entry.id,
			book: entry.book,
			chapter: entry.chapter,
			startVerse: entry.start_verse,
			endVerse: entry.end_verse,
			text: entry.text,
			userId: entry.user_id,
			author: authors.get(entry.user_id) || "Group member",
			createdAt: entry.created_at,
			canManage: entry.user_id === user.id || memberRole === "admin",
		}));

	return NextResponse.json(entries);
}

export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;
	const { searchParams } = req.nextUrl;
	const book = searchParams.get("book")?.trim();
	const chapter = Number(searchParams.get("chapter"));
	let parsedBody: unknown;
	try {
		parsedBody = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}
	if (
		typeof parsedBody !== "object" ||
		parsedBody === null ||
		Array.isArray(parsedBody)
	) {
		return NextResponse.json({ error: "Invalid commentary body" }, { status: 400 });
	}
	const body = parsedBody as {
		text?: unknown;
		startVerse?: unknown;
		endVerse?: unknown;
	};

	const selectedVerse = searchParams.has("verse")
		? Number(searchParams.get("verse"))
		: null;
	const startVerse =
		typeof body.startVerse === "number" ? body.startVerse : selectedVerse;
	const endVerse =
		typeof body.endVerse === "number" ? body.endVerse : selectedVerse;
	const text = typeof body.text === "string" ? body.text.trim() : "";

	if (
		!book ||
		!Number.isInteger(chapter) ||
		chapter < 1 ||
		typeof startVerse !== "number" ||
		!Number.isInteger(startVerse) ||
		startVerse < 1 ||
		startVerse > MAX_VERSE_NUMBER ||
		typeof endVerse !== "number" ||
		!Number.isInteger(endVerse) ||
		endVerse < startVerse ||
		endVerse > MAX_VERSE_NUMBER ||
		!text ||
		text.length > 20000
	) {
		return NextResponse.json(
			{ error: "Provide a passage range and commentary under 20,000 characters" },
			{ status: 400 },
		);
	}

	if (!(await isGroupMember(user.id, groupId))) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const userResult = await db.query<{ display_name: string }>(
		`SELECT display_name FROM users WHERE id = $1`,
		[user.id],
	);
	if (!userResult.rows[0]) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	const id = crypto.randomUUID();
	const createdAt = new Date();
	await db.query(
		`INSERT INTO commentary
		 (id, group_id, book, chapter, start_verse, end_verse, text, user_id, created_at)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
		[
			id,
			groupId,
			book,
			chapter,
			startVerse,
			endVerse,
			text,
			user.id,
			createdAt,
		],
	);

	return NextResponse.json(
		{
			id,
			book,
			chapter,
			startVerse,
			endVerse,
			text,
			userId: user.id,
			author: userResult.rows[0].display_name,
			createdAt: createdAt.toISOString(),
			canManage: true,
		},
		{ status: 201 },
	);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;
	const memberRole = await getGroupRole(user.id, groupId);
	if (!memberRole) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	let parsedBody: unknown;
	try {
		parsedBody = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}
	if (
		typeof parsedBody !== "object" ||
		parsedBody === null ||
		Array.isArray(parsedBody)
	) {
		return NextResponse.json({ error: "Invalid commentary body" }, { status: 400 });
	}
	const body = parsedBody as {
		id?: unknown;
		text?: unknown;
		startVerse?: unknown;
		endVerse?: unknown;
	};
	const id = typeof body.id === "string" ? body.id.trim() : "";
	const text = typeof body.text === "string" ? body.text.trim() : "";
	const { startVerse, endVerse } = body;

	if (
		!id ||
		!text ||
		text.length > 20000 ||
		typeof startVerse !== "number" ||
		!Number.isInteger(startVerse) ||
		startVerse < 1 ||
		startVerse > MAX_VERSE_NUMBER ||
		typeof endVerse !== "number" ||
		!Number.isInteger(endVerse) ||
		endVerse < startVerse ||
		endVerse > MAX_VERSE_NUMBER
	) {
		return NextResponse.json(
			{ error: "Provide a passage range and commentary under 20,000 characters" },
			{ status: 400 },
		);
	}

	const commentaryResult = await db.query<Pick<CommentaryRow, "id" | "user_id">>(
		`SELECT id, user_id FROM commentary WHERE id = $1 AND group_id = $2`,
		[id, groupId],
	);
	const commentary = commentaryResult.rows[0];
	if (!commentary) {
		return NextResponse.json({ error: "Commentary not found" }, { status: 404 });
	}
	if (commentary.user_id !== user.id && memberRole !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	await db.query(
		`UPDATE commentary SET start_verse = $1, end_verse = $2, text = $3 WHERE id = $4`,
		[startVerse, endVerse, text, id],
	);

	return NextResponse.json({ id, text, startVerse, endVerse });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;
	const memberRole = await getGroupRole(user.id, groupId);
	if (!memberRole) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	let parsedBody: unknown;
	try {
		parsedBody = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}
	if (
		typeof parsedBody !== "object" ||
		parsedBody === null ||
		Array.isArray(parsedBody)
	) {
		return NextResponse.json({ error: "Invalid commentary body" }, { status: 400 });
	}
	const body = parsedBody as { id?: unknown };
	const id = typeof body.id === "string" ? body.id.trim() : "";
	if (!id) {
		return NextResponse.json({ error: "Commentary id is required" }, { status: 400 });
	}

	const commentaryResult = await db.query<Pick<CommentaryRow, "id" | "user_id">>(
		`SELECT id, user_id FROM commentary WHERE id = $1 AND group_id = $2`,
		[id, groupId],
	);
	const commentary = commentaryResult.rows[0];
	if (!commentary) {
		return NextResponse.json({ error: "Commentary not found" }, { status: 404 });
	}
	if (commentary.user_id !== user.id && memberRole !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	await db.query(`DELETE FROM commentary WHERE id = $1`, [id]);
	return NextResponse.json({ message: "Commentary deleted" });
}
