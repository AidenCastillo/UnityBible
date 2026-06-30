import jwt from "jsonwebtoken"

export function verifyAuth(req: Request) {
  const auth = req.headers.get("Authorization")
  if (!auth) return null

  const token = auth.replace("Bearer ", "")
  try {
    return jwt.verify(token, process.env.JWT_SECRET!)
  } catch {
    return null
  }
}
