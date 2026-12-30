import { NextResponse } from "next/server";
import {
	databaseMode,
	db,
	hasSupabaseServiceRoleKey,
	supabase,
} from "@/lib/db";
import { verifyAuth } from "@/lib/auth";

export async function GET(req: Request) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	if (databaseMode === "postgres") {
		const userRes = await db.query(
			"SELECT id, email, display_name, role, church_name FROM users WHERE id = $1 LIMIT 1",
			[user.id],
		);
		if (userRes.rows.length === 0) {
			return NextResponse.json(
				{ error: "User not found" },
				{ status: 404 },
			);
		}
		const groupRes = await db.query(
			`SELECT g.id, g.name, g.code, g.description, g.settings, gm.role
			 FROM groups g JOIN group_members gm ON g.id = gm.group_id
			 WHERE gm.user_id = $1`,
			[user.id],
		);
		return NextResponse.json({
			...userRes.rows[0],
			group: groupRes.rows.length ? groupRes.rows : null,
		});
	}

	if (!supabase) {
		return NextResponse.json(
			{ error: "Supabase is not configured" },
			{ status: 500 },
		);
	}
	if (!hasSupabaseServiceRoleKey) {
		return NextResponse.json(
			{
				error: "Set SUPABASE_SERVICE_ROLE_KEY to enable Supabase profile access.",
			},
			{ status: 500 },
		);
	}
	// Get user details
	let { data: userData, error: userError } = await supabase
		.from("users")
		.select("id, email, display_name, role, church_name")
		.eq("id", user.id)
		.maybeSingle();

	if (userError) {
		return NextResponse.json({ error: userError.message }, { status: 500 });
	}

	if (!userData) {
		const { data: authUserData, error: authUserError } =
			await supabase.auth.admin.getUserById(user.id);
		if (authUserError || !authUserData.user) {
			return NextResponse.json(
				{
					error:
						authUserError?.message ||
						"Authenticated user not found",
				},
				{ status: 500 },
			);
		}

		const authUser = authUserData.user;
		const displayName =
			typeof authUser.user_metadata?.display_name === "string"
				? authUser.user_metadata.display_name
				: "";
		const { data: createdProfile, error: profileError } = await supabase
			.from("users")
			.upsert(
				{
					id: authUser.id,
					email: authUser.email,
					display_name: displayName,
					role: "member",
				},
				{ onConflict: "id" },
			)
			.select("id, email, display_name, role, church_name")
			.single();

		if (profileError || !createdProfile) {
			return NextResponse.json(
				{
					error:
						profileError?.message ||
						"Unable to create user profile",
				},
				{ status: 500 },
			);
		}
		userData = createdProfile;
	}

	const { data: groupsData, error: groupsError } = await supabase
		.from("group_members")
		.select(
			`
			role,
			groups (
				id,
				name,
				code,
				description,
				settings
			)
		`,
		)
		.eq("user_id", user.id);

	if (groupsError) {
		return NextResponse.json(
			{ error: groupsError.message },
			{ status: 500 },
		);
	}

	interface GroupMemberJoin {
		role: string;
		groups: {
			id: string;
			name: string;
			code: string;
			description: string | null;
			settings: {
				theme: string;
				notifications: boolean;
			};
		} | null;
	}

	const groupsDataTyped = (groupsData as unknown as GroupMemberJoin[]) || [];

	const groups = groupsDataTyped
		.map((gm) => {
			if (!gm.groups) return null;
			return {
				id: gm.groups.id,
				name: gm.groups.name,
				code: gm.groups.code,
				description: gm.groups.description,
				settings: gm.groups.settings,
				role: gm.role,
			};
		})
		.filter((item): item is NonNullable<typeof item> => item !== null);

	if (groups.length === 0) {
		return NextResponse.json({ ...userData, group: null });
	}

	return NextResponse.json({ ...userData, group: groups });
}
