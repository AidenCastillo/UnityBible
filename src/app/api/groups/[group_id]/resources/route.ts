// /api/group/[group_id]/resources
import { NextRequest, NextResponse } from "next/server";
import { verifyAuth } from "@/lib/auth";
import { RouteContext } from "@/lib/Types";
import { db } from "@/lib/db";
// import { prisma } from "@/lib/prisma";

interface ResourceFile {
	id: string;
	name: string;
	type: "file" | "folder";
	parent_id: string | null;
	size?: number;
	created_at: string;
}

const resourceFiles: ResourceFile[] = [
	{
		id: "1",
		name: "document.pdf",
		type: "file",
		parent_id: null,
		size: 1024,
		created_at: "2023-01-01T00:00:00Z",
	},
	{
		id: "2",
		name: "images",
		type: "folder",
		parent_id: null,
		created_at: "2023-01-01T00:00:00Z",
	},
	{
		id: "3",
		name: "image1.png",
		type: "file",
		parent_id: "2",
		size: 2048,
		created_at: "2023-01-01T00:00:00Z",
	},
];

// For now, just return a placeholder response of temporary data in resourceFiles
export async function GET(req: NextRequest, context: RouteContext) {
	const user = await verifyAuth(req);

	if (!user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { group_id: groupId } = await context.params;

	// Check if the user is a member of the group
	const membershipRes = await db.query(
		`SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2`,
		[groupId, user.id],
	);

	if (membershipRes.rows.length === 0) {
		return NextResponse.json({ error: "Forbidden" }, { status: 403 });
	}

	// Placeholder data for resource file
	// return only the files and folders that belong to the group and the current folder
	const parentFolderId = req.nextUrl.searchParams.get("parent") || null;
	const filteredFiles = resourceFiles.filter(
		(file) => file.parent_id === parentFolderId,
	);

	return NextResponse.json(filteredFiles);
}
