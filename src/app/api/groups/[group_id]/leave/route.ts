// /api/groups/[group_id]/leave

import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { RouteContext } from "@/lib/Types";

export async function POST(req: NextRequest, context: RouteContext) {
	const { group_id: groupId } = await context.params;
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	// Check if the user is a member of the group
	const membershipRes = await db.query(
		`SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);

	if (membershipRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// Prevent the user from leaving if they are the last member of the group or if they are the owner of the group
	const groupRes = await db.query(`SELECT * FROM groups WHERE id = $1`, [
		groupId,
	]);

	if (groupRes.rows.length === 0) {
		return NextResponse.json({ error: "Group not found" }, { status: 404 });
	}

	const group = groupRes.rows[0];

	if (group.created_by === user.id) {
		return NextResponse.json(
			{ error: "Group owner cannot leave the group" },
			{ status: 403 },
		);
	}

	// Remove the user from the group
	const deleteRes = await db.query(
		`DELETE FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);

	if (deleteRes.rowCount === 0) {
		return NextResponse.json(
			{ error: "Failed to leave group" },
			{ status: 500 },
		);
	}

	return NextResponse.json({ message: "Successfully left the group" });
}
