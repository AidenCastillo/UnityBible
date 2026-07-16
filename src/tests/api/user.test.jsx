// import { token } from "../shared.ts";

// Test create user endpoint
describe("POST /api/auth/register", () => {
	it("should create a new user", async () => {
		const res = await fetch("http://localhost:3000/api/auth/register", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttest@example.com",
				password: "password123",
				display_name: "Test User",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("id");
	});

	it("should not create a user with an existing email", async () => {
		const res = await fetch("http://localhost:3000/api/auth/register", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttest@example.com",
				password: "password123",
				display_name: "Test User",
			}),
		});
		expect(res.status).toBe(409);
	});
});

describe("POST /api/auth/login & GET /api/auth/me", () => {
	let token;
	it("should log in a user and return a JWT token", async () => {
		const res = await fetch("http://localhost:3000/api/auth/login", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				email: "jesttest@example.com",
				password: "password123",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("token");
		token = data.token;
	});
	it("should return the logged-in user's information", async () => {
		const res = await fetch("http://localhost:3000/api/auth/me", {
			method: "GET",
			headers: {
				Authorization: `Bearer ${token}`,
			},
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("display_name", "Test User");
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
				email: "jesttest@example.com",
				password: "password123",
			}),
		});

		expect(res.status).toBe(200);
		const data = await res.json();
		expect(data).toHaveProperty("success", true);
	});
});
