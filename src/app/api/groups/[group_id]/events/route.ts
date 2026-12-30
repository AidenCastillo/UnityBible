import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { RouteContext, RecurringGroupEvent } from "@/lib/Types";
import { RRule, rrulestr } from "rrule";

// type Event = {
// 	id: string;
// 	group_id: string;
// 	created_by: string;
// 	title: string;
// 	description: string;
// 	start_time: string;
// 	end_time: string;
// 	location?: string;
// 	recurrence_rule?: string;
// 	created_at: string;
// };

function expandRecurring(
	event: RecurringGroupEvent,
	startRange: Date,
	endRange: Date,
): RecurringGroupEvent[] {
	if (!event.recurrence_rule) return [];

	const rule = rrulestr(event.recurrence_rule, {
		dtstart: new Date(event.start_time),
	});

	const dates = rule.between(startRange, endRange);

	return dates.map((date) => ({
		...event,
		instance_id: `${event.id}_${date.toISOString()}`,
		start_time: date.toISOString(),
		end_time: new Date(
			date.getTime() +
				(new Date(event.end_time).getTime() -
					new Date(event.start_time).getTime()),
		).toISOString(),
		recurring: true,
	}));
}

export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	// Validate membership
	const membershipRes = await db.query(
		`SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[guid, user.id],
	);

	if (membershipRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// Parse query params
	const { searchParams } = new URL(req.url);
	const startDate = searchParams.get("start_date");
	const endDate = searchParams.get("end_date");

	if (!startDate || !endDate) {
		return NextResponse.json(
			{ error: "Missing required query parameters" },
			{ status: 400 },
		);
	}

	const startRange = new Date(startDate);
	const endRange = new Date(endDate);

	/* Fetch all events for the group */
	const events = await db.query<RecurringGroupEvent>(
		`SELECT * FROM group_events WHERE group_id = $1`,
		[guid],
	);

	const finalEvents = [];

	for (const event of events.rows) {
		if (event.recurrence_rule) {
			// Expand recurring events
			finalEvents.push(...expandRecurring(event, startRange, endRange));
		} else {
			// Single event
			const start = new Date(event.start_time);
			const end = new Date(event.end_time);

			if (start >= startRange && end <= endRange) {
				finalEvents.push(event);
			}
		}
	}

	return NextResponse.json(finalEvents);
}

export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	const {
		title,
		description,
		start_time,
		end_time,
		location,
		recurrence_rule,
	} = await req.json();

	if (!title || !start_time || !end_time) {
		return NextResponse.json(
			{ error: "Missing required fields" },
			{ status: 400 },
		);
	}

	// Check admin role
	const groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
     WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);

	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// Insert event
	const insertRes = await db.query(
		`INSERT INTO group_events 
      (id, group_id, created_by, title, description, start_time, end_time, location, recurrence_rule, created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING *`,
		[
			crypto.randomUUID(),
			guid,
			user.id,
			title,
			description || "",
			start_time,
			end_time,
			location || null,
			recurrence_rule || null,
			new Date(),
		],
	);

	return NextResponse.json(insertRes.rows[0], { status: 201 });
}
