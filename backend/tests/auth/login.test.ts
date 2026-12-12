
import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { createUser } from "../helpers/users";
import { clearTables } from "../helpers/db";

describe("POST /api/auth/login", () => {
  const app = createApp();

  beforeEach(async () => {
    await clearTables();
    await createUser();
  });

  afterAll(async () => {
    await pool.end();
  });

  it("logs in a user with valid credentials and returns a token", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "password123",
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
  });
});
