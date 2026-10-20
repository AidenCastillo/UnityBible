import { supabase } from "./db";

export async function verifyAuth(req: Request): Promise<{ id: string } | null> {
	const auth = req.headers.get("Authorization");
	const apiKey = req.headers.get("X-API-Key");

	if (apiKey) {
		if (apiKey === process.env.TEST_API_KEY) {
			return { id: process.env.TEST_USER_ID! };
		}
		return null;
	}

	if (!auth || !auth.startsWith("Bearer ")) {
		return null;
	}

	const token = auth.replace("Bearer ", "");
	if (!token) return null;

	try {
		// Let Supabase verify the JWT and fetch the real user record securely
		const {
			data: { user },
			error,
		} = await supabase.auth.getUser(token);

		if (error || !user) {
			return null;
		}

		// Return the validated user ID
		return { id: user.id };
	} catch {
		return null;
	}
}
