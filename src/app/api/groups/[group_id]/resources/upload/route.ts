import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { RouteContext } from "@/lib/Types";
import {
	authorizeGroupResources,
	validResourceName,
	validateResourceParent,
} from "../access";

const MAX_PDF_SIZE = 15 * 1024 * 1024;
const MAX_MARKDOWN_SIZE = 2 * 1024 * 1024;

export async function POST(req: NextRequest, context: RouteContext) {
	const { group_id: groupId } = await context.params;
	const access = await authorizeGroupResources(req, groupId, true);
	if ("response" in access) return access.response;

	let formData: FormData;
	try {
		formData = await req.formData();
	} catch {
		return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
	}

	const uploadedFile = formData.get("file");
	if (!(uploadedFile instanceof File)) {
		return NextResponse.json({ error: "File is required" }, { status: 400 });
	}
	const name = validResourceName(uploadedFile.name);
	if (!name) {
		return NextResponse.json({ error: "Invalid file name" }, { status: 400 });
	}
	const extension = name.split(".").pop()?.toLowerCase();
	if (extension !== "pdf" && extension !== "md") {
		return NextResponse.json(
			{ error: "Only PDF and Markdown files are supported" },
			{ status: 415 },
		);
	}

	const isPdf = extension === "pdf";
	const maxSize = isPdf ? MAX_PDF_SIZE : MAX_MARKDOWN_SIZE;
	if (uploadedFile.size === 0 || uploadedFile.size > maxSize) {
		return NextResponse.json(
			{ error: `File must be between 1 byte and ${Math.floor(maxSize / 1024 / 1024)} MB` },
			{ status: 413 },
		);
	}

	const parentValue = formData.get("parent");
	if (parentValue !== null && typeof parentValue !== "string") {
		return NextResponse.json({ error: "Invalid parent folder" }, { status: 400 });
	}
	const parentId =
		typeof parentValue === "string" && parentValue.length > 0
			? parentValue
			: null;
	if (!(await validateResourceParent(groupId, parentId))) {
		return NextResponse.json({ error: "Folder not found" }, { status: 404 });
	}

	let content: string;
	if (isPdf) {
		const bytes = new Uint8Array(await uploadedFile.arrayBuffer());
		if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
			return NextResponse.json({ error: "The file is not a valid PDF" }, { status: 400 });
		}
		content = Buffer.from(bytes).toString("base64");
	} else {
		content = await uploadedFile.text();
		if (Buffer.byteLength(content, "utf8") > MAX_MARKDOWN_SIZE) {
			return NextResponse.json(
				{ error: "Markdown files must be 2 MB or smaller" },
				{ status: 413 },
			);
		}
	}

	const result = await db.query(
		`INSERT INTO group_resources
		 (id, group_id, name, type, parent_id, content, mime_type, size, created_at)
		 VALUES ($1, $2, $3, 'file', $4, $5, $6, $7, $8)
		 RETURNING id, name, type, parent_id, size, mime_type, created_at`,
		[
			randomUUID(),
			groupId,
			name,
			parentId,
			content,
			isPdf ? "application/pdf" : "text/markdown",
			uploadedFile.size,
			new Date().toISOString(),
		],
	);

	return NextResponse.json(result.rows[0], { status: 201 });
}
