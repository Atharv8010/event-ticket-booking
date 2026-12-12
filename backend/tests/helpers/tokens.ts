import jwt from "jsonwebtoken";

interface TokenPayload {
  id: number;
  role: "user" | "admin";
}

export function generateToken(
  payload: TokenPayload,
  options: jwt.SignOptions = { expiresIn: "1h" }
): string {
  return jwt.sign(payload, process.env.JWT_SECRET!, options);
}