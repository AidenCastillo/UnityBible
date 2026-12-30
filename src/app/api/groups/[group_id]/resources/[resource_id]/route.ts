import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
	authorizeGroupResources,
	validResourceName,
} from "../access";

type ResourceContext = {
	params: Promise<{ group_id: string; resource_id: string }>;
};

interface ResourceContent {
	id: string;
	name: string;
	type: "file" | "folder";
	content: string | null;
	mime_type: string | null;
	size: number | null;
}

async function findResource(groupId: string, resourceId: string) {
	const result = await db.query<ResourceContent>(
		`SELECT id, name, type, content, mime_type, size
		 FROM group_resources WHERE id = $1 AND group_id = $2`,
		[resourceId, groupId],
	);
	return result.rows[0] ?? null;
}

export async function GET(req: NextRequest, context: ResourceContext) {
	const { group_id: groupId, resource_id: resourceId } = await context.params;
	const access = await authorizeGroupResources(req, groupId);
	if ("response" in access) return access.response;

	const resource = await findResource(groupId, resourceId);
	if (!resource || resource.type !== "file") {
		return NextResponse.json({ error: "Resource not found" }, { status: 404 });
	}
	if (resource.mime_type === "text/markdown") {
		return NextResponse.json({
			id: resource.id,
			name: resource.name,
			content: resource.content ?? "",
		});
	}
	if (resource.mime_type !== "application/pdf" || !resource.content) {
		return NextResponse.json({ error: "Resource content is unavailable" }, { status: 500 });
	}

	const bytes = Buffer.from(resource.content, "base64");
	return new Response(bytes, {
		headers: {
			"Content-Type": "application/pdf",
			"Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(resource.name)}`,
			"Content-Length": String(bytes.byteLength),
			"X-Content-Type-Options": "nosniff",
		},
	});
}

export async function PUT(req: NextRequest, context: ResourceContext) {
	const { group_id: groupId, resource_id: resourceId } = await context.params;
	const access = await authorizeGroupResources(req, groupId, true);
	if ("response" in access) return access.response;

	const resource = await findResource(groupId, resourceId);
	if (!resource) {
		return NextResponse.json({ error: "Resource not found" }, { status: 404 });
	}

	let body: { name?: unknown; content?: unknown };
	try {
		body = await req.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
	}
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return NextResponse.json({ error: "Invalid resource update" }, { status: 400 });
	}

	const name =
		body.name === undefined
			? resource.name
			: validResourceName(body.name, resource.mime_type === "text/markdown");
	if (!name) {
		return NextResponse.json({ error: "Invalid resource name" }, { status: 400 });
	}
	if (body.content !== undefined && resource.mime_type !== "text/markdown") {
		return NextResponse.json(
			{ error: "Only Markdown resources can be edited" },
			{ status: 400 },
		);
	}
	if (
		body.content !== undefined &&
		(typeof body.content !== "string" ||
			Buffer.byteLength(body.content, "utf8") > 2 * 1024 * 1024)
	) {
		return NextResponse.json({ error: "Invalid Markdown content" }, { status: 400 });
	}
	if (body.name === undefined && body.content === undefined) {
		return NextResponse.json({ error: "No changes provided" }, { status: 400 });
	}

	const updatedContent =
		typeof body.content === "string" ? body.content : resource.content;
	await db.query(
		`UPDATE group_resources
		 SET name = $1, content = $2, size = $3
		 WHERE id = $4`,
		[
			name,
			updatedContent,
			resource.mime_type === "text/markdown" && typeof body.content === "string"
				? Buffer.byteLength(body.content, "utf8")
				: resource.size,
			resourceId,
		],
	);
	return NextResponse.json({ id: resourceId, name, content: updatedContent });
}

export async function DELETE(req: NextRequest, context: ResourceContext) {
	const { group_id: groupId, resource_id: resourceId } = await context.params;
	const access = await authorizeGroupResources(req, groupId, true);
	if ("response" in access) return access.response;

	const resource = await findResource(groupId, resourceId);
	if (!resource) {
		return NextResponse.json({ error: "Resource not found" }, { status: 404 });
	}

	await db.query(`DELETE FROM group_resources WHERE id = $1`, [resourceId]);
	return NextResponse.json({ success: true });
}
