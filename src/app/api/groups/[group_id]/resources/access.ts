import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function authorizeGroupResources(
	req: NextRequest,
	groupId: string,
	requireLeader = false,
) {
	const user = await verifyAuth(req);
	if (!user) {
		return {
			response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
		};
	}

	const membership = await db.query<{ role: string }>(
		`SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);
	if (membership.rows.length === 0) {
		return {
			response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
		};
	}

	const isLeader = membership.rows[0].role === "admin";
	if (requireLeader && !isLeader) {
		return {
			response: NextResponse.json(
				{ error: "Only group leaders can manage resources" },
				{ status: 403 },
			),
		};
	}

	return { userId: user.id, isLeader };
}

export function validResourceName(value: unknown, markdown = false) {
	if (
		typeof value !== "string" ||
		value.trim().length === 0 ||
		value.length > 255 ||
		/[\/\\\x00-\x1f\x7f]/.test(value)
	) {
		return null;
	}

	const name = value.trim();
	if (markdown && !/\.md$/i.test(name)) return null;
	return name;
}

export async function validateResourceParent(
	groupId: string,
	parentId: string | null,
) {
	if (!parentId) return true;

	const parent = await db.query<{ type: string }>(
		`SELECT type FROM group_resources WHERE id = $1 AND group_id = $2`,
		[parentId, groupId],
	);
	return parent.rows[0]?.type === "folder";
}
