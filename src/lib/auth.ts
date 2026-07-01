import jwt from "jsonwebtoken"

interface Request {
  headers: {
    get(name: string): string | null;
  };
}

export function verifyAuth(req: Request): Promise<{ id: string } | null> {
  const auth = req.headers.get("Authorization")
  if (!auth) return Promise.resolve(null)

  const token = auth.replace("Bearer ", "")
  try {
    return Promise.resolve(jwt.verify(token, process.env.JWT_SECRET!) as { id: string })
  } catch {
    return Promise.resolve(null)
  }
}
