import { NextRequest } from "next/server";
import {
	DELETE,
	GET,
	PATCH,
	POST,
} from "@/app/api/groups/[group_id]/commentary/route";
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
const routeContext = { params: Promise.resolve({ group_id: "group-1" }) };

describe("group Bible commentary", () => {
	beforeEach(() => {
		query.mockReset();
		auth.mockReset().mockResolvedValue({ id: "user-1" });
	});

	it("returns commentary that spans the requested verse", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "note-1",
						book: "John",
						chapter: 3,
						start_verse: 4,
						end_verse: 6,
						text: "A note",
						user_id: "author-1",
						created_at: "2026-01-01T00:00:00.000Z",
					},
					{
						id: "note-2",
						book: "John",
						chapter: 3,
						start_verse: 7,
						end_verse: 8,
						text: "Another note",
						user_id: "author-2",
						created_at: "2026-01-01T00:00:00.000Z",
					},
				],
			})
			.mockResolvedValueOnce({ rows: [{ display_name: "Reader" }] });

		const response = await GET(
			new NextRequest(
				"http://localhost/api/groups/group-1/commentary?book=John&chapter=3&verse=5",
			),
			routeContext,
		);

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual([
			expect.objectContaining({
				id: "note-1",
				startVerse: 4,
				endVerse: 6,
				author: "Reader",
			}),
		]);
	});

	it("stores the selected inclusive verse range for the group", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({ rows: [{ display_name: "Reader" }] })
			.mockResolvedValueOnce({ rows: [] });

		const response = await POST(
			new NextRequest(
				"http://localhost/api/groups/group-1/commentary?book=John&chapter=3",
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						text: "**Shared note**",
						startVerse: 16,
						endVerse: 18,
					}),
				},
			),
			routeContext,
		);

		expect(response.status).toBe(201);
		expect(query.mock.calls[2][1]).toEqual(
			expect.arrayContaining(["group-1", "John", 3, 16, 18, "**Shared note**"]),
		);
	});

	it("rejects a range whose end precedes its start", async () => {
		const response = await POST(
			new NextRequest(
				"http://localhost/api/groups/group-1/commentary?book=John&chapter=3",
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						text: "Invalid range",
						startVerse: 18,
						endVerse: 16,
					}),
				},
			),
			routeContext,
		);

		expect(response.status).toBe(400);
		expect(query).not.toHaveBeenCalled();
	});

	it("allows an author to edit their note and passage range", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({ rows: [{ id: "note-1", user_id: "user-1" }] })
			.mockResolvedValueOnce({ rows: [] });

		const response = await PATCH(
			new NextRequest("http://localhost/api/groups/group-1/commentary", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					id: "note-1",
					text: "Updated note",
					startVerse: 12,
					endVerse: 13,
				}),
			}),
			routeContext,
		);

		expect(response.status).toBe(200);
		expect(query.mock.calls[2][1]).toEqual([12, 13, "Updated note", "note-1"]);
	});

	it("does not allow a group member to edit another author's note", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({ rows: [{ id: "note-1", user_id: "another-user" }] });

		const response = await PATCH(
			new NextRequest("http://localhost/api/groups/group-1/commentary", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					id: "note-1",
					text: "Unauthorized edit",
					startVerse: 1,
					endVerse: 1,
				}),
			}),
			routeContext,
		);

		expect(response.status).toBe(403);
		expect(query).toHaveBeenCalledTimes(2);
	});

	it("allows a group admin to remove another author's note", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "admin" }] })
			.mockResolvedValueOnce({ rows: [{ id: "note-1", user_id: "another-user" }] })
			.mockResolvedValueOnce({ rows: [] });

		const response = await DELETE(
			new NextRequest("http://localhost/api/groups/group-1/commentary", {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id: "note-1" }),
			}),
			routeContext,
		);

		expect(response.status).toBe(200);
		expect(query.mock.calls[2][1]).toEqual(["note-1"]);
	});
});
