import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { RouteContext } from "@/lib/Types";
import {
	authorizeGroupResources,
	validResourceName,
	validateResourceParent,
} from "./access";

interface ResourceRow {
	id: string;
	name: string;
	type: "file" | "folder";
	parent_id: string | null;
	size: number | null;
	mime_type: string | null;
	created_at: string;
}

export async function GET(req: NextRequest, context: RouteContext) {
	const { group_id: groupId } = await context.params;
	const access = await authorizeGroupResources(req, groupId);
	if ("response" in access) return access.response;

	const parentId = req.nextUrl.searchParams.get("parent") || null;
	if (!(await validateResourceParent(groupId, parentId))) {
		return NextResponse.json({ error: "Folder not found" }, { status: 404 });
	}

	const resources = await db.query<ResourceRow>(
		`SELECT id, name, type, parent_id, size, mime_type, created_at
		 FROM group_resources WHERE group_id = $1 ORDER BY created_at DESC`,
		[groupId],
	);
	const files = resources.rows
		.filter((resource) => resource.parent_id === parentId)
		.map((resource) => ({
			...resource,
			parent_id: resource.parent_id || null,
		}));

	return NextResponse.json({ files, isLeader: access.isLeader });
}

export async function POST(req: NextRequest, context: RouteContext) {
	const { group_id: groupId } = await context.params;
	const access = await authorizeGroupResources(req, groupId, true);
	if ("response" in access) return access.response;

	let body: { name?: unknown; type?: unknown; content?: unknown; parent_id?: unknown };
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}

	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
	}
	const type = body.type;
	if (type !== "folder" && type !== "markdown") {
		return NextResponse.json({ error: "Invalid resource type" }, { status: 400 });
	}

	const name = validResourceName(body.name, type === "markdown");
	if (!name) {
		return NextResponse.json({ error: "Invalid resource name" }, { status: 400 });
	}
	const content = body.content === undefined ? "" : body.content;
	const markdownContent = typeof content === "string" ? content : "";
	if (
		(type === "markdown" && typeof content !== "string") ||
		(type === "folder" && body.content !== undefined) ||
		(type === "markdown" &&
			Buffer.byteLength(markdownContent, "utf8") > 2 * 1024 * 1024)
	) {
		return NextResponse.json({ error: "Invalid resource content" }, { status: 400 });
	}

	if (
		body.parent_id !== undefined &&
		body.parent_id !== null &&
		typeof body.parent_id !== "string"
	) {
		return NextResponse.json({ error: "Invalid parent folder" }, { status: 400 });
	}
	const parentId =
		typeof body.parent_id === "string" && body.parent_id.length > 0
			? body.parent_id
			: null;
	if (!(await validateResourceParent(groupId, parentId))) {
		return NextResponse.json({ error: "Folder not found" }, { status: 404 });
	}

	const id = randomUUID();
	const createdAt = new Date().toISOString();
	const mimeType = type === "markdown" ? "text/markdown" : null;
	const result = await db.query<ResourceRow>(
		`INSERT INTO group_resources
		 (id, group_id, name, type, parent_id, content, mime_type, size, created_at)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		 RETURNING id, name, type, parent_id, size, mime_type, created_at`,
		[
			id,
			groupId,
			name,
			type === "folder" ? "folder" : "file",
			parentId,
			type === "markdown" ? markdownContent : null,
			mimeType,
			type === "markdown"
				? Buffer.byteLength(markdownContent, "utf8")
				: null,
			createdAt,
		],
	);

	return NextResponse.json(result.rows[0], { status: 201 });
}
