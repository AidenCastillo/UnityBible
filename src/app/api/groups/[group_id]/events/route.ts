import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { RouteContext } from "@/lib/Types";

export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	const { searchParams } = new URL(req.url);

	const startDate = searchParams.get("start_date");
	const endDate = searchParams.get("end_date");

	const eventsRes = await db.query(
		`SELECT e.id, e.title, e.description, e.start_time, e.end_time
         FROM group_events e
            JOIN group_members gm ON e.group_id = gm.group_id
            WHERE gm.user_id = $1 AND e.group_id = $2
            AND e.start_time >= $3 AND e.end_time <= $4`,
		[user.id, guid, startDate, endDate],
	);

	return NextResponse.json({ events: eventsRes.rows });
}

// POST /api/groups/[group_id]/events body: { title, description, start_time, end_time }
export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	const { title, description, start_time, end_time } = await req.json();

	// sanitize input
	if (!title || !description || !start_time || !end_time) {
		return NextResponse.json(
			{ error: "Missing required fields" },
			{ status: 400 },
		);
	}

	console.log(
		"Creating event for user:",
		user.id,
		"and group:",
		guid,
		"with title:",
		title,
		"and description:",
		description,
		"from:",
		start_time,
		"to:",
		end_time,
	);

	// Check if user is admin of the group
	const groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);

	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const insertRes = await db.query(
		`INSERT INTO group_events (id, group_id, title, created_by, description, start_time, end_time, location, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
		[
			crypto.randomUUID(),
			guid,
			title,
			user.id,
			description,
			start_time,
			end_time,
			null, // location
			new Date(), // created_at
		],
	);

	return NextResponse.json(insertRes.rows[0], { status: 201 });
}
