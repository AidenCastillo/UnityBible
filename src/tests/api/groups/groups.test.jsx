let groupID;

describe("POST /api/groups/create", () => {
	it("should create a new group", async () => {
		const apiKey = process.env.TEST_API_KEY;

		const res = await fetch("http://localhost:3000/api/groups/create", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-API-Key": apiKey,
			},
			body: JSON.stringify({
				name: "Jest Test Group",
				description: "This is a test group",
				code: "JEST123",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("id");
		groupID = data.id;
	});

	it("should not create a group with an existing name", async () => {
		const res = await fetch("http://localhost:3000/api/groups/create", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-API-Key": process.env.TEST_API_KEY,
			},
			body: JSON.stringify({
				name: "Jest Test Group",
				description: "This is a test group",
				code: "JEST123",
			}),
		});
		expect(res.status).toBe(409);
	});
});

describe("GET /api/groups/:group_id", () => {
	it("should retrieve a group by ID", async () => {
		const res = await fetch(`http://localhost:3000/api/groups/${groupID}`, {
			method: "GET",
			headers: {
				"X-API-Key": process.env.TEST_API_KEY,
			},
		});
		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("id", groupID);
	});
});

describe("DELETE /api/groups/:group_id", () => {
	it("should delete a group by ID", async () => {
		const res = await fetch(`http://localhost:3000/api/groups/${groupID}`, {
			method: "DELETE",
			headers: {
				"X-API-Key": process.env.TEST_API_KEY,
			},
		});
		expect(res.status).toBe(200);
	});
});
