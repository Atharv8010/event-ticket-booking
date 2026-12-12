import bcrypt from "bcryptjs";
import pool from "../../src/config/db";

interface CreateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: "user" | "admin";
}

export async function createUser(input: CreateUserInput = {}) {
  const name = input.name ?? "Test User";
  const email = (input.email ?? "test@example.com").toLowerCase();
  const password = input.password ?? "password123";
  const role = input.role ?? "user";

  // Low rounds keep tests fast
  const passwordHash = await bcrypt.hash(password, 4);

  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role`,
    [name, email, passwordHash, role]
  );

  // Return plain password so tests can log in with it
  return { ...result.rows[0], password };
}