// /api/groups/[group_id]/prayers

import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { Prayer, RouteContext } from "@/lib/Types";

// FLAGS
// 0x0001 - Display user's display name instead of "Anonymous" for prayers
// 0x0002 - Show as answered prayer
// 0x0004 - Show as urgent prayer
// 0x0008 - for future use
// 0x0010 - for future use

// GET: Fetch all prayers for a group
export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;

	// Check if the user is a member of the group
	const membershipRes = await db.query(
		`SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);

	if (membershipRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// Fetch prayers for the group
	const prayersRes = await db.query(
		`SELECT p.id, p.group_id, p.author_id, p.author_display_name, p.content, p.created_at, p.type
         FROM prayers p
         JOIN users u ON p.author_id = u.id
         WHERE p.group_id = $1
         ORDER BY p.created_at DESC`,
		[groupId],
	);

	if (prayersRes.rows.length === 0) {
		return NextResponse.json(
			{ error: "No prayers found" },
			{ status: 404 },
		);
	}

	// Map the results to include the author's display name if the flag is set
	const prayers: Prayer[] = prayersRes.rows.map((prayer) => {
		const displayName =
			(prayer.type & 0x0001) !== 0
				? prayer.author_display_name
				: "Anonymous";
		const author_id = (prayer.type & 0x0001) !== 0 ? prayer.author_id : 0;
		return {
			id: prayer.id,
			group_id: prayer.group_id,
			author_id: author_id,
			author_display_name: displayName,
			content: prayer.content,
			created_at: prayer.created_at,
			type: prayer.type,
		};
	});
	return NextResponse.json(prayers);
}

export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const author_display_name = await db
		.query(`SELECT display_name FROM users WHERE id = $1`, [user.id])
		.then((res) => res.rows[0].display_name);

	const { group_id: groupId } = await context.params;

	// Check if the user is a member of the group
	const membershipRes = await db.query(
		`SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);

	if (membershipRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const { content, type } = await req.json();

	if (!content || typeof content !== "string") {
		return NextResponse.json({ error: "Invalid content" }, { status: 400 });
	}

	if (typeof type !== "number") {
		return NextResponse.json({ error: "Invalid type" }, { status: 400 });
	}

	if (type < 0 || type > 0x000f) {
		return NextResponse.json(
			{ error: "Invalid type value" },
			{ status: 400 },
		);
	}

	if (content.length > 1000) {
		return NextResponse.json(
			{ error: "Content exceeds maximum length of 1000 characters" },
			{ status: 400 },
		);
	}

	// Insert the new prayer into the database
	const insertRes = await db.query(
		`INSERT INTO prayers (id, group_id, author_id, author_display_name, content, created_at, type)
        VALUES ($1, $2, $3, $4, $5, NOW(), $6) RETURNING id, group_id, author_id, author_display_name, content, created_at, type`,
		[
			crypto.randomUUID(),
			groupId,
			user.id,
			author_display_name,
			content,
			type,
		],
	);
	return NextResponse.json(insertRes.rows[0]);
}

export async function DELETE(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;

	// Check if the user is a member of the group
	const membershipRes = await db.query(
		`SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);

	if (membershipRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const body = await req.json();
	const { prayer_id } = body;

	// Check if the prayer exists and belongs to the user
	console.log(
		"Checking if prayer exists and belongs to user:",
		prayer_id,
		user.id,
	);
	const existingPrayerRes = await db.query(
		`SELECT * FROM prayers WHERE id = $1 AND author_id = $2`,
		[prayer_id, user.id],
	);

	if (existingPrayerRes.rows.length === 0) {
		return NextResponse.json(
			{ error: "Prayer not found or not owned by user" },
			{ status: 404 },
		);
	}

	// Delete the prayer
	await db.query(`DELETE FROM prayers WHERE id = $1`, [prayer_id]);

	return NextResponse.json(
		{ message: "Prayer deleted successfully" },
		{ status: 200 },
	);
}
