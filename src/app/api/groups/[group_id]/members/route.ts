import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { RouteContext } from "@/lib/Types";

export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	console.log(
		"Fetching group members for user:",
		user.id,
		"and group:",
		guid,
	);

	const membersRes = await db.query(
		`SELECT u.id, u.display_name, u.email, gm.role FROM users u
         JOIN group_members gm ON u.id = gm.user_id
         WHERE gm.group_id = $1`,
		[guid],
	);

	return NextResponse.json(membersRes.rows);
}

// Add a new member to the group
// body: { userId: string, role: "admin" | "member" }
export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	// check if the user is an admin of the group
	const adminCheckRes = await db.query(
		`SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[guid, user.id],
	);

	if (
		adminCheckRes.rows.length === 0 ||
		adminCheckRes.rows[0].role !== "admin"
	) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const { userId, role } = await req.json();

	console.log(
		"Adding user to group:",
		user.id,
		"and group:",
		guid,
		"with role:",
		role,
	);

	const insertRes = await db.query(
		`INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3) RETURNING *`,
		[guid, userId, role],
	);

	return NextResponse.json(insertRes.rows[0]);
}

export async function PATCH(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	// check if the user is an admin of the group
	const adminCheckRes = await db.query(
		`SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[guid, user.id],
	);

	if (
		adminCheckRes.rows.length === 0 ||
		adminCheckRes.rows[0].role !== "admin"
	) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const { userId, role } = await req.json();

	// Check if the user to be updated is the same as the current user
	if (userId === user.id) {
		return NextResponse.json(
			{ error: "Cannot change your own role" },
			{ status: 400 },
		);
	}

	// Check if the user to be updated is the owner of the group (created_by)
	const ownerCheckRes = await db.query(
		`SELECT created_by FROM groups WHERE id = $1`,
		[guid],
	);
	if (
		ownerCheckRes.rows.length > 0 &&
		ownerCheckRes.rows[0].created_by === userId
	) {
		return NextResponse.json(
			{ error: "Cannot change the role of the group owner" },
			{ status: 400 },
		);
	}

	// Check if the user to be updated is an admin of the group, only group owners can change the role of other admins
	const targetUserRoleRes = await db.query(
		`SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[guid, userId],
	);
	if (
		targetUserRoleRes.rows.length > 0 &&
		targetUserRoleRes.rows[0].role === "admin" &&
		ownerCheckRes.rows.length > 0 &&
		ownerCheckRes.rows[0].created_by !== user.id
	) {
		return NextResponse.json(
			{ error: "Cannot change the role of another admin" },
			{ status: 400 },
		);
	}

	// Check if the role is valid
	if (role !== "member" && role !== "admin") {
		return NextResponse.json(
			{ error: "Invalid role. Must be 'member' or 'admin'" },
			{ status: 400 },
		);
	}

	console.log(
		"Updating user role in group:",
		user.id,
		"and group:",
		guid,
		"with role:",
		role,
	);

	const updateRes = await db.query(
		`UPDATE group_members SET role = $3 WHERE group_id = $1 AND user_id = $2 RETURNING *`,
		[guid, userId, role],
	);

	return NextResponse.json(updateRes.rows[0]);
}

export async function DELETE(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	const json = await req.json();

	// check if user is admin of the group
	const groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);

	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// check if user is in json, if so, remove them from the group
	if (json && json.userId) {
		const userIdToRemove = json.userId;

		const removeRes = await db.query(
			`DELETE FROM group_members WHERE group_id = $1 AND user_id = $2 RETURNING *`,
			[guid, userIdToRemove],
		);

		if (removeRes.rowCount === 0) {
			return NextResponse.json(
				{ error: "User not found in group" },
				{ status: 404 },
			);
		}

		return NextResponse.json({
			message: "User removed from group successfully",
		});
	}
}
