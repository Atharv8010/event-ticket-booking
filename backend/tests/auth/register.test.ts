import request from "supertest";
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
      .send({ name: "Baba", email: "baba@example.com", password: "password123" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      name: "Baba",
      email: "baba@example.com",
      role: "user",
    });
    expect(res.body.id).toBeDefined();
    expect(res.body).not.toHaveProperty("password");
    expect(res.body).not.toHaveProperty("password_hash");
  });
});