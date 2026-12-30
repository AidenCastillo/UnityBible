import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import jwt from "jsonwebtoken";
import { verifyAuth } from "@/lib/auth";

// Create a new group
export async function POST(req: Request) {
	const user: { id: string } | null = await verifyAuth(req);
	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}
	const { name, settings, code, description } = await req.json();

	if (!name || !code) {
		return NextResponse.json(
			{ error: "Name and code are required" },
			{ status: 400 },
		);
	}

	const id = crypto.randomUUID();

	// Check if group code already exists
	let existingGroup = await db.query(
		`SELECT id FROM groups WHERE code = $1 LIMIT 1`,
		[code],
	);

	if (existingGroup.rows.length > 0) {
		console.log("Group code already exists");
		return NextResponse.json(
			{ error: "Group code already exists" },
			{ status: 409 },
		);
	}

	existingGroup = await db.query(
		`SELECT id FROM groups WHERE name = $1 LIMIT 1`,
		[name],
	);
	if (existingGroup.rows.length > 0) {
		console.log("Group name already exists");
		return NextResponse.json(
			{ error: "Group name already exists" },
			{ status: 409 },
		);
	}

	const group = await db.query(
		`INSERT INTO groups (name, created_at, settings, code, description, id, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
		[name, new Date(), settings, code, description, id, user.id],
	);

	if (!group.rows[0]) {
		console.log("Failed to create group");
		return NextResponse.json(
			{ error: "Failed to create group" },
			{ status: 500 },
		);
	}

	// Add the user to the group automatically into groups column with the role of "admin"
	await db.query(
		`INSERT INTO group_members (user_id, group_id, role)
         VALUES ($1, $2, 'admin')`,
		[user.id, id],
	);

	return NextResponse.json(group.rows[0], { status: 200 });
}
