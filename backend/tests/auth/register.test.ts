
import request from "supertest";
import bcrypt from "bcryptjs";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";

describe("POST /api/auth/register", () => {
  const app = createApp();

  beforeEach(async () => {
    await clearTables();
  });

  afterAll(async () => {
    await pool.end();
  });

  it("registers a user and does not expose the password", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "user",
        email: "user@example.com",
        password: "password123",
      });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: "user",
      email: "user@example.com",
      role: "user",
    });
    expect(res.body.id).toBeDefined();
    expect(res.body).not.toHaveProperty("password");
    expect(res.body).not.toHaveProperty("password_hash");
  });

  it("stores the password as a bcrypt hash", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "user",
        email: "user@example.com",
        password: "password123",
      });

    const result = await pool.query(
      "SELECT password_hash FROM users WHERE email = $1",
      ["user@example.com"]
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].password_hash).not.toBe("password123");
    expect(
      await bcrypt.compare("password123", result.rows[0].password_hash)
    ).toBe(true);
  });

  it("returns 409 when the email is already registered", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "user",
        email: "user@example.com",
        password: "password123",
      });

    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        email: "user@example.com",
        password: "password123",
      });

    expect(res.status).toBe(409);
  });

  it("returns 400 when name is missing", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        email: "user@example.com",
        password: "password123",
      });

    expect(res.status).toBe(400);
  });

  it("returns 400 when email is missing", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "user",
        password: "password123",
      });

    expect(res.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        name: "user",
        email: "user@example.com",
      });

    expect(res.status).toBe(400);
  });
});
