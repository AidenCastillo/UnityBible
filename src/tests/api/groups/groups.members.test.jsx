let groupID;
let userID1;
let userID2;
let token1;
let token2;

describe("Group Members API Tests", () => {
	it("should create a new user", async () => {
		const res = await fetch("http://localhost:3000/api/auth/register", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttestgroupmembers@example.com",
				password: "password123",
				display_name: "Jest Test Group Members User",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("id");
		userID1 = data.id;
	});

	it("should create another user", async () => {
		const res = await fetch("http://localhost:3000/api/auth/register", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttestgroupmembers2@example.com",
				password: "password123",
				display_name: "Jest Test Group Members User 2",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("id");
		userID2 = data.id;
	});
});

// Test create group endpoint
describe("POST /api/groups/create", () => {
	it("should create a new group", async () => {
		const tokenData = await fetch("http://localhost:3000/api/auth/login", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttestgroupmembers@example.com",
				password: "password123",
			}),
		}).then((res) => res.json());
		token1 = tokenData.token;

		const tokenData2 = await fetch("http://localhost:3000/api/auth/login", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttestgroupmembers2@example.com",
				password: "password123",
			}),
		}).then((res) => res.json());
		token2 = tokenData2.token;

		const res = await fetch("http://localhost:3000/api/groups/create", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${token1}`,
			},
			body: JSON.stringify({
				name: "Jest Test Members Group",
				description: "This is a test group",
				code: "MEMBERS123",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("id");
		groupID = data.id;
	});
});

// add users to the group, then test the members endpoint
describe("POST /api/groups/:group_id/members", () => {
	it("should add a member to the group", async () => {
		const res = await fetch(
			`http://localhost:3000/api/groups/${groupID}/members`,
			{
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token1}`,
				},
				body: JSON.stringify({
					userId: userID2,
					role: "member",
				}),
			},
		);
		expect(res.status).toBe(200);
		const data = await res.json();
		// group_id, joined_at, role, user_id
		expect(data).toHaveProperty("group_id", groupID);
		expect(data).toHaveProperty("user_id", userID2);
		expect(data).toHaveProperty("role", "member");
	});
});

describe("PATCH /api/groups/:group_id/members", () => {
	it("should update a member's role to admin", async () => {
		const res = await fetch(
			`http://localhost:3000/api/groups/${groupID}/members`,
			{
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token1}`,
				},
				body: JSON.stringify({
					userId: userID2,
					role: "admin",
				}),
			},
		);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("group_id", groupID);
		expect(data).toHaveProperty("user_id", userID2);
		expect(data).toHaveProperty("role", "admin");
	});

	it("should update a member's role back to member", async () => {
		const res = await fetch(
			`http://localhost:3000/api/groups/${groupID}/members`,
			{
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token1}`,
				},
				body: JSON.stringify({
					userId: userID2,
					role: "member",
				}),
			},
		);
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("group_id", groupID);
		expect(data).toHaveProperty("user_id", userID2);
		expect(data).toHaveProperty("role", "member");
	});

	it("should not allow a non-admin to update a member's role", async () => {
		const res = await fetch(
			`http://localhost:3000/api/groups/${groupID}/members`,
			{
				method: "PATCH",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token2}`,
				},
				body: JSON.stringify({
					userId: userID1,
					role: "admin",
				}),
			},
		);
		expect(res.status).toBe(403);
	});
});

describe("DELETE /api/auth/register", () => {
	it("should delete a user", async () => {
		const res = await fetch("http://localhost:3000/api/auth/register", {
			method: "DELETE",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttestgroupmembers@example.com",
				password: "password123",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("success", true);
	});
	it("should delete the second user", async () => {
		const res = await fetch("http://localhost:3000/api/auth/register", {
			method: "DELETE",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttestgroupmembers2@example.com",
				password: "password123",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("success", true);
	});
	// This is due to cascade delete, when the owner of the group is deleted, the group should also be deleted
	it("should show the group deleted if owner is deleted", async () => {
		const res = await fetch(`http://localhost:3000/api/groups/${groupID}`, {
			method: "GET",
			headers: {
				"X-API-Key": process.env.TEST_API_KEY,
			},
		});
		expect(res.status).toBe(404);
	});
});
