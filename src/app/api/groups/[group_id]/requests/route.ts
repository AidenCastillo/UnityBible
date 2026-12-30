import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { GroupJoinRequest, RouteContext } from "@/lib/Types";

export async function GET(req: NextRequest, context: RouteContext) {
	// check if user is admin of the group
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

	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const requestsRes = await db.query(
		`SELECT r.id, r.user_id, u.display_name, u.email, r.status FROM group_join_requests r
         JOIN users u ON r.user_id = u.id
         WHERE r.group_id = $1 AND r.status = 'pending'`,
		[guid],
	);

	return NextResponse.json(requestsRes.rows);
}

// POST /api/groups/[group_id]/requests?id=<request_id>&action=approve|reject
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

	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const { searchParams } = new URL(req.url);
	const requestId = searchParams.get("id");
	const action = searchParams.get("action");

	if (
		!requestId ||
		!action ||
		!["approve", "reject", "reject_reapply"].includes(action)
	) {
		return NextResponse.json({ error: "Invalid request" }, { status: 400 });
	}

	if (action === "reject_reapply") {
		// Delete the request to allow the user to reapply later
		await db.query(
			`DELETE FROM group_join_requests WHERE id = $1 AND group_id = $2`,
			[requestId, guid],
		);
		return NextResponse.json({
			message: "Request rejected, user can reapply",
		});
	}

	const status = action === "approve" ? "approved" : "rejected";

	await db.query(
		`UPDATE group_join_requests SET status = $1 WHERE id = $2 AND group_id = $3`,
		[status, requestId, guid],
	);

	if (status === "approved") {
		// Add user to group_members
		const userRes = await db.query(
			`SELECT user_id FROM group_join_requests WHERE id = $1 AND group_id = $2`,
			[requestId, guid],
		);
		if (userRes.rows.length > 0) {
			const userId = userRes.rows[0].user_id;
			await db.query(
				`INSERT INTO group_members (user_id, group_id, role) VALUES ($1, $2, 'member')`,
				[userId, guid],
			);
		}
	}

	return NextResponse.json({ message: `Request ${status}` });
}
