import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { findByEmail } from "../repositories/authRepository";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";

export async function login(email: string, password: string): Promise<string> {
  const user = await findByEmail(email.toLowerCase());

  if (!user) {
    throw new InvalidCredentialsError();
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    throw new InvalidCredentialsError();
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing");
  }

  return jwt.sign({ id: user.id, role: user.role }, secret, {
    expiresIn: "1h",
  });
}