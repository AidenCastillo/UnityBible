import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { Settings } from "@/lib/Types";

export async function GET(req: NextRequest) {
	const auth = await verifyAuth(req);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { searchParams } = new URL(req.url);
	const userID = searchParams.get("user_id");
	if (!userID) {
		return NextResponse.json({ error: "Missing userId" }, { status: 400 });
	}

	// return more user data for the current user, but only return id and display_name for other users
	console.log("Fetching user data for user:", userID, "auth id:", auth.id);
	if (auth.id !== userID) {
		const usersRes = await db.query(
			"SELECT id, display_name FROM users WHERE id = $1 ORDER BY display_name",
			[userID],
		);

		if (usersRes.rowCount === 0) {
			return NextResponse.json(
				{ error: "User not found" },
				{ status: 404 },
			);
		}
		return NextResponse.json(usersRes.rows[0]);
	}

	const usersRes = await db.query(
		"SELECT id, display_name, email, church_name FROM users WHERE id = $1 ORDER BY display_name",
		[userID],
	);

	if (usersRes.rowCount === 0) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	return NextResponse.json(usersRes.rows[0]);
}

// Only allow the user to update their own settings, or an admin to update any user's settings
export async function POST(req: NextRequest) {
	const auth = await verifyAuth(req);
	if (!auth) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { searchParams } = new URL(req.url);
	const userID = searchParams.get("user_id");
	if (!userID) {
		return NextResponse.json({ error: "Missing userId" }, { status: 400 });
	}

	const userData: Settings = await req.json();
	if (!userData || typeof userData !== "object") {
		return NextResponse.json(
			{ error: "Invalid user data" },
			{ status: 400 },
		);
	}
	let updateRes;
	if (userData.display_name) {
		console.log("Updating display name to:", userData);
		if (userData.display_name.length < 1) {
			return NextResponse.json(
				{ error: "Display name too short" },
				{ status: 400 },
			);
		}
		if (userData.display_name.length > 50) {
			return NextResponse.json(
				{ error: "Display name too long" },
				{ status: 400 },
			);
		}

		updateRes = await db.query(
			"UPDATE users SET display_name = $1 WHERE id = $2 RETURNING id, display_name",
			[userData.display_name, userID],
		);
	}
	if (userData.email) {
		if (userData.email.length > 100) {
			return NextResponse.json(
				{ error: "Email too long" },
				{ status: 400 },
			);
		}
		updateRes = await db.query(
			"UPDATE users SET email = $1 WHERE id = $2 RETURNING id, email",
			[userData.email, userID],
		);
	}
	if (userData.password) {
		if (userData.password.length < 8) {
			return NextResponse.json(
				{ error: "Password too short" },
				{ status: 400 },
			);
		}
		// Hash the password before storing it
		const hashedPassword = await crypto.subtle.digest(
			"SHA-256",
			new TextEncoder().encode(userData.password),
		);
		updateRes = await db.query(
			"UPDATE users SET password = $1 WHERE id = $2 RETURNING id",
			[hashedPassword, userID],
		);
	}
	if (userData.church_name) {
		if (userData.church_name.length > 100) {
			return NextResponse.json(
				{ error: "Church name too long" },
				{ status: 400 },
			);
		}
		updateRes = await db.query(
			"UPDATE users SET church_name = $1 WHERE id = $2 RETURNING id, church_name",
			[userData.church_name, userID],
		);
	}

	if (!updateRes || updateRes.rowCount === 0) {
		return NextResponse.json({ error: "User not found" }, { status: 404 });
	}

	return NextResponse.json(updateRes.rows[0], { status: 200 });
}
