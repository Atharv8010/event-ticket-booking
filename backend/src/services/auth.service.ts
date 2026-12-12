import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  findByEmail,
  findUserByEmail,
  createUser,
} from "../repositories/auth.repository";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";
import { EmailAlreadyExistsError } from "../errors/EmailAlreadyExistsError";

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

export async function register(
  name: string,
  email: string,
  password: string
) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    throw new EmailAlreadyExistsError();
  }

  const passwordHash = await bcrypt.hash(password, 10);

  return createUser(name.trim(), normalizedEmail, passwordHash);
}