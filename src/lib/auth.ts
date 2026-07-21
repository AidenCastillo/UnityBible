import jwt from "jsonwebtoken";

// Verify the auth token or api key and return the user id if valid, otherwise return null
export function verifyAuth(req: Request): Promise<{ id: string } | null> {
	const auth = req.headers.get("Authorization");
	const apiKey = req.headers.get("X-API-Key");
	// If auth is api key, return user id from api key
	if (!auth && !apiKey) return Promise.resolve(null);

	if (apiKey) {
		if (apiKey === process.env.TEST_API_KEY) {
			return Promise.resolve({ id: process.env.TEST_USER_ID! });
		}
		return Promise.resolve(null);
	}

	if (!auth || !auth.startsWith("Bearer ")) {
		return Promise.resolve(null);
	}
	const token = auth.replace("Bearer ", "");
	if (!token) {
		return Promise.resolve(null);
	}

	try {
		return Promise.resolve(
			jwt.verify(token, process.env.JWT_SECRET!) as { id: string },
		);
	} catch {
		return Promise.resolve(null);
	}
}
