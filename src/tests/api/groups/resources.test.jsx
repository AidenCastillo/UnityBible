import { NextRequest } from "next/server";
import {
	GET as getResources,
	POST as createResource,
} from "@/app/api/groups/[group_id]/resources/route";
import { GET as getResource } from "@/app/api/groups/[group_id]/resources/[resource_id]/route";
import { POST as uploadResource } from "@/app/api/groups/[group_id]/resources/upload/route";
import { db } from "@/lib/db";
import { verifyAuth } from "@/lib/auth";

jest.mock("@/lib/db", () => ({
	db: { query: jest.fn() },
}));
jest.mock("@/lib/auth", () => ({
	verifyAuth: jest.fn(),
}));

const query = db.query;
const auth = verifyAuth;
const groupContext = { params: Promise.resolve({ group_id: "group-1" }) };
const resourceContext = {
	params: Promise.resolve({ group_id: "group-1", resource_id: "resource-1" }),
};

function jsonRequest(path, method, body) {
	return new NextRequest(`http://localhost${path}`, {
		method,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

describe("group resources API", () => {
	beforeEach(() => {
		query.mockReset();
		auth.mockReset().mockResolvedValue({ id: "user-1" });
	});

	it("lists group files to members and reports leader permissions", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "resource-1",
						name: "guide.md",
						type: "file",
						parent_id: null,
						size: 12,
						mime_type: "text/markdown",
						created_at: "2026-01-01T00:00:00.000Z",
					},
				],
			});

		const response = await getResources(
			new NextRequest("http://localhost/api/groups/group-1/resources"),
			groupContext,
		);

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({
			files: [
				expect.objectContaining({ id: "resource-1", name: "guide.md" }),
			],
			isLeader: false,
		});
	});

	it("rejects resource creation by non-leaders", async () => {
		query.mockResolvedValueOnce({ rows: [{ role: "member" }] });

		const response = await createResource(
			jsonRequest("/api/groups/group-1/resources", "POST", {
				type: "markdown",
				name: "guide.md",
				content: "## Study guide",
			}),
			groupContext,
		);

		expect(response.status).toBe(403);
		expect(query).toHaveBeenCalledTimes(1);
	});

	it("allows leaders to create a Markdown resource", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "admin" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "resource-1",
						name: "guide.md",
						type: "file",
						parent_id: null,
						size: 12,
						mime_type: "text/markdown",
					},
				],
			});

		const response = await createResource(
			jsonRequest("/api/groups/group-1/resources", "POST", {
				type: "markdown",
				name: "guide.md",
				content: "## Study guide",
			}),
			groupContext,
		);

		expect(response.status).toBe(201);
		expect(query.mock.calls[1][1]).toEqual(
			expect.arrayContaining(["guide.md", "## Study guide", "text/markdown"]),
		);
	});

	it("allows leaders to create a root folder with a null parent", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "admin" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "folder-1",
						name: "asdf",
						type: "folder",
						parent_id: null,
					},
				],
			});

		const response = await createResource(
			jsonRequest("/api/groups/group-1/resources", "POST", {
				name: "asdf",
				type: "folder",
				parent_id: null,
			}),
			groupContext,
		);

		expect(response.status).toBe(201);
		expect(query.mock.calls[1][1][4]).toBeNull();
	});

	it("stores uploaded PDF bytes for leader-created resources", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "admin" }] })
			.mockResolvedValueOnce({
				rows: [{ id: "resource-1", name: "study.pdf" }],
			});
		const formData = new FormData();
		formData.append("file", new File(["%PDF-test"], "study.pdf"));
		const request = new NextRequest(
			"http://localhost/api/groups/group-1/resources/upload",
			{ method: "POST", body: formData },
		);

		const response = await uploadResource(request, groupContext);

		expect(response.status).toBe(201);
		expect(query.mock.calls[1][1]).toEqual(
			expect.arrayContaining([Buffer.from("%PDF-test").toString("base64")]),
		);
	});

	it("downloads PDF bytes only for group members", async () => {
		const pdf = Buffer.from("%PDF-test");
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "resource-1",
						name: "study.pdf",
						type: "file",
						content: pdf.toString("base64"),
						mime_type: "application/pdf",
						size: pdf.byteLength,
					},
				],
			});

		const response = await getResource(
			new NextRequest("http://localhost/api/groups/group-1/resources/resource-1"),
			resourceContext,
		);

		expect(response.status).toBe(200);
		expect(response.headers.get("content-disposition")).toContain("study.pdf");
		expect(Buffer.from(await response.arrayBuffer())).toEqual(pdf);
	});
});
