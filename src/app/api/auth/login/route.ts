// import { NextResponse } from "next/server";
// import { db } from "@/lib/db";
// import bcrypt from "bcrypt";
// import jwt from "jsonwebtoken";

// export async function POST(req: Request) {
// 	const { email, password } = await req.json();

// 	const result = await db.query(`SELECT * FROM users WHERE email = $1`, [
// 		email,
// 	]);

// 	const user = result.rows[0];
// 	if (!user)
// 		return NextResponse.json({ error: "Invalid email" }, { status: 400 });

// 	const valid = await bcrypt.compare(password, user.password_hash);
// 	if (!valid)
// 		return NextResponse.json(
// 			{ error: "Invalid password" },
// 			{ status: 400 },
// 		);

// 	const token = jwt.sign(
// 		{ id: user.id, role: user.role },
// 		process.env.JWT_SECRET!,
// 		{ expiresIn: "7d" },
// 	);

// 	return NextResponse.json({ token: token });
// }
