import { NextRequest } from "next/server";
import {
	GET as getPosts,
	POST as createPost,
} from "@/app/api/groups/[group_id]/posts/route";
import { POST as submitVote } from "@/app/api/groups/[group_id]/posts/[post_id]/poll/route";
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
const pollContext = {
	params: Promise.resolve({ group_id: "group-1", post_id: "post-1" }),
};

describe("group post polls", () => {
	beforeEach(() => {
		query.mockReset();
		auth.mockReset().mockResolvedValue({ id: "user-1" });
	});

	it("creates a post with a question and poll options", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({ rows: [{ display_name: "Reader" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "post-1",
						group_id: "group-1",
						author_id: "user-1",
						author_display_name: "Reader",
						content: "",
						created_at: "2026-01-01T00:00:00.000Z",
					},
				],
			});

		const response = await createPost(
			new NextRequest("http://localhost/api/groups/group-1/posts", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					content: "",
					poll: { question: "Which day?", options: ["Saturday", "Sunday"] },
				}),
			}),
			groupContext,
		);

		expect(response.status).toBe(201);
		await expect(response.json()).resolves.toEqual(
			expect.objectContaining({
				poll: {
					question: "Which day?",
					options: [
						{ label: "Saturday", votes: 0 },
						{ label: "Sunday", votes: 0 },
					],
					myVote: null,
				},
			}),
		);
		expect(query.mock.calls[2][1][7]).toBe(
			JSON.stringify(["Saturday", "Sunday"]),
		);
	});

	it("shows vote totals and the current member's selection", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						id: "post-1",
						group_id: "group-1",
						author_id: "user-2",
						author_display_name: "Another member",
						content: "",
						created_at: "2026-01-01T00:00:00.000Z",
						poll_question: "Which day?",
						poll_options_json: '["Saturday","Sunday"]',
					},
				],
			})
			.mockResolvedValueOnce({
				rows: [
					{ post_id: "post-1", user_id: "user-1", option_index: 1 },
					{ post_id: "post-1", user_id: "user-2", option_index: 0 },
				],
			});

		const response = await getPosts(
			new NextRequest("http://localhost/api/groups/group-1/posts"),
			groupContext,
		);

		await expect(response.json()).resolves.toEqual([
			expect.objectContaining({
				poll: {
					question: "Which day?",
					options: [
						{ label: "Saturday", votes: 1 },
						{ label: "Sunday", votes: 1 },
					],
					myVote: 1,
				},
			}),
		]);
	});

	it("updates a member's vote on the same poll", async () => {
		query
			.mockResolvedValueOnce({ rows: [{ role: "member" }] })
			.mockResolvedValueOnce({
				rows: [
					{
						poll_question: "Agree?",
						poll_options_json: '["yes","no"]',
					},
				],
			})
			.mockResolvedValueOnce({ rows: [{ id: "vote-1" }] })
			.mockResolvedValueOnce({ rows: [] });

		const response = await submitVote(
			new NextRequest(
				"http://localhost/api/groups/group-1/posts/post-1/poll",
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ optionIndex: 1 }),
				},
			),
			pollContext,
		);

		expect(response.status).toBe(200);
		expect(query.mock.calls[3][1]).toEqual([1, "vote-1"]);
	});
});
