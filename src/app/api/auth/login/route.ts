import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { databaseMode, db, supabase } from "@/lib/db";

export async function POST(req: Request) {
	const { email, password } = await req.json();

	if (!email || !password) {
		return NextResponse.json(
			{ error: "Email and password required" },
			{ status: 400 },
		);
	}

	if (databaseMode === "postgres") {
		const result = await db.query(
			"SELECT * FROM users WHERE email = $1",
			[email],
		);
		const user = result.rows[0] as
			| { id: string; role: string; password_hash: string }
			| undefined;
		if (!user) {
			return NextResponse.json({ error: "Invalid email" }, { status: 400 });
		}
		if (!(await bcrypt.compare(password, user.password_hash))) {
			return NextResponse.json({ error: "Invalid password" }, { status: 400 });
		}
		const token = jwt.sign(
			{ id: user.id, role: user.role },
			process.env.JWT_SECRET!,
			{ expiresIn: "7d" },
		);
		return NextResponse.json({ token });
	}

	if (!supabase) {
		return NextResponse.json({ error: "Supabase is not configured" }, { status: 500 });
	}
	const { data, error } = await supabase.auth.signInWithPassword({
		email,
		password,
	});

	if (error || !data.session) {
		return NextResponse.json(
			{ error: error?.message || "Invalid credentials" },
			{ status: 401 },
		);
	}

	return NextResponse.json({ token: data.session.access_token });
}
