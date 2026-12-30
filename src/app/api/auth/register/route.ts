import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { randomUUID } from "crypto";
import {
	databaseMode,
	db,
	hasSupabaseServiceRoleKey,
	supabase,
	supabaseAuth,
} from "@/lib/db";

export async function POST(req: Request) {
	const { email, password, display_name } = await req.json();

	if (!email || !password) {
		return NextResponse.json(
			{ error: "Email and password required" },
			{ status: 400 },
		);
	}
	if (password.length < 8) {
		return NextResponse.json({ error: "Password too short" }, { status: 400 });
	}

	if (databaseMode === "postgres") {
		const existing = await db.query(
			"SELECT id FROM users WHERE email = $1",
			[email],
		);
		if (existing.rows.length > 0) {
			return NextResponse.json(
				{ error: "Email already registered" },
				{ status: 409 },
			);
		}
		const hash = await bcrypt.hash(password, 10);
		const id = randomUUID();
		await db.query(
			"INSERT INTO users (id, email, password_hash, display_name, role) VALUES ($1, $2, $3, $4, $5)",
			[id, email, hash, display_name || "", "member"],
		);
		return NextResponse.json({ id, success: true });
	}

	if (!supabase || !supabaseAuth) {
		return NextResponse.json({ error: "Supabase is not configured" }, { status: 500 });
	}
	if (!hasSupabaseServiceRoleKey) {
		return NextResponse.json(
			{ error: "Set SUPABASE_SERVICE_ROLE_KEY to register Supabase users." },
			{ status: 500 },
		);
	}
	const { data, error } = await supabaseAuth.auth.signUp({
		email,
		password,
		options: { data: { display_name: display_name || "" } },
	});

	if (error) {
		const status = error.status === 422 ? 409 : 400;
		return NextResponse.json({ error: error.message }, { status });
	}
	if (!data.user) {
		return NextResponse.json(
			{ error: "Registration did not create a user" },
			{ status: 400 },
		);
	}

	const { error: profileError } = await supabase.from("users").upsert({
		id: data.user.id,
		email,
		display_name: display_name || "",
		role: "member",
	});
	if (profileError) {
		return NextResponse.json({ error: profileError.message }, { status: 500 });
	}

	return NextResponse.json({ id: data.user.id, success: true });
}

export async function DELETE(req: Request) {
	const { email, password } = await req.json();
	if (!email || !password) {
		return NextResponse.json(
			{ error: "Email and password required" },
			{ status: 400 },
		);
	}

	if (databaseMode === "postgres") {
		const existing = await db.query(
			"SELECT id, password_hash FROM users WHERE email = $1",
			[email],
		);
		const user = existing.rows[0] as
			| { id: string; password_hash: string }
			| undefined;
		if (!user) {
			return NextResponse.json({ error: "User not found" }, { status: 404 });
		}
		if (!(await bcrypt.compare(password, user.password_hash))) {
			return NextResponse.json({ error: "Incorrect password" }, { status: 401 });
		}
		await db.query("DELETE FROM users WHERE id = $1", [user.id]);
		return NextResponse.json({ success: true });
	}

	if (!supabase) {
		return NextResponse.json({ error: "Supabase is not configured" }, { status: 500 });
	}
	if (!hasSupabaseServiceRoleKey) {
		return NextResponse.json(
			{ error: "Set SUPABASE_SERVICE_ROLE_KEY to manage Supabase users." },
			{ status: 500 },
		);
	}
	const { data, error } = await supabase.auth.signInWithPassword({
		email,
		password,
	});
	if (error || !data.user) {
		return NextResponse.json(
			{ error: "Invalid credentials" },
			{ status: 401 },
		);
	}

	const { error: deleteError } = await supabase.auth.admin.deleteUser(data.user.id);
	if (deleteError) {
		return NextResponse.json({ error: deleteError.message }, { status: 500 });
	}

	return NextResponse.json({ success: true });
}
