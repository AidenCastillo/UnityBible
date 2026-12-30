import jwt from "jsonwebtoken";
import { databaseMode, supabase } from "./db";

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
		if (databaseMode === "supabase") {
			if (!supabase) return null;
			const {
				data: { user },
				error,
			} = await supabase.auth.getUser(token);

			if (error || !user) return null;
			return { id: user.id };
		}

		const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
			id?: string;
			userId?: string;
		};
		const id = payload.id || payload.userId;
		return id ? { id } : null;
	} catch {
		return null;
	}
}
