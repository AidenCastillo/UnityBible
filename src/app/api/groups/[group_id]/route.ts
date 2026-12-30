// Return the group details for the given group_id
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { RouteContext } from "@/lib/Types";

// GET /api/groups/[group_id]
export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	const groupRes = await db.query(
		`SELECT g.id, g.name, g.code, g.description, g.settings FROM groups g
         JOIN group_members gm ON g.id = gm.group_id
         WHERE gm.user_id = $1 AND g.id = $2`,
		[user.id, guid],
	);

	if (groupRes.rows.length === 0) {
		return NextResponse.json({ error: "Group not found" }, { status: 404 });
	}

	return NextResponse.json(groupRes.rows[0]);
}

export async function POST(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	// check if user is admin of the group
	let groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);
	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	const url = new URL(req.url);
	const name = url.searchParams.get("name");
	const code = url.searchParams.get("code");
	const description = url.searchParams.get("description");

	const updates: string[] = [];
	const values: string[] = [];
	let index = 1;

	if (name) {
		updates.push(`name = $${index++}`);
		values.push(name);
	}
	if (code) {
		updates.push(`code = $${index++}`);
		values.push(code);
	}

	if (description) {
		updates.push(`description = $${index++}`);
		values.push(description);
	}

	if (updates.length === 0) {
		return NextResponse.json(
			{ error: "No updates provided" },
			{ status: 400 },
		);
	}

	values.push(guid);

	const updateQuery = `UPDATE groups SET ${updates.join(", ")} WHERE id = $${index} RETURNING *`;
	groupRes = await db.query(updateQuery, values);

	if (groupRes.rowCount === 0) {
		return NextResponse.json(
			{ error: "Group not found or not owned by user" },
			{ status: 404 },
		);
	}

	return NextResponse.json({ message: "Group updated successfully" });
}

export async function DELETE(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: guid } = await context.params;

	// check if user is admin of the group
	let groupRes = await db.query(
		`SELECT gm.role FROM group_members gm
         WHERE gm.user_id = $1 AND gm.group_id = $2`,
		[user.id, guid],
	);
	if (groupRes.rows.length === 0 || groupRes.rows[0].role !== "admin") {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// delete the group
	groupRes = await db.query(`DELETE FROM groups WHERE id = $1 RETURNING *`, [
		guid,
	]);

	if (groupRes.rowCount === 0) {
		return NextResponse.json(
			{ error: "Group not found or not owned by user" },
			{ status: 404 },
		);
	}

	return NextResponse.json({ message: "Group deleted successfully" });
}
