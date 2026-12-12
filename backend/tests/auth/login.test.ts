
import request from "supertest";
import jwt from "jsonwebtoken";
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

  it("logs in with valid credentials and returns a token", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "password123",
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
  });

  it("returns a valid JWT with user id, role and expiry", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "password123",
      });

    const decoded = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET!
    ) as jwt.JwtPayload;

    expect(decoded.id).toBeDefined();
    expect(decoded.role).toBe("user");
    expect(decoded.exp).toBeDefined();
  });

  it("matches email case-insensitively", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "TEST@EXAMPLE.COM",
        password: "password123",
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();
  });

  it("returns 401 for an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "test@example.com",
        password: "wrongpassword",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it("returns 401 for an unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: "password123",
      });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Invalid email or password");
  });

  it("returns 400 when email is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ password: "password123" });

    expect(response.status).toBe(400);
  });

  it("returns 400 when password is missing", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "test@example.com" });

    expect(response.status).toBe(400);
  });

  it("does not expose password or password hash in the response", async () => {
  const response = await request(app)
    .post("/api/auth/login")
    .send({
      email: "test@example.com",
      password: "password123",
    });

  expect(response.status).toBe(200);
  expect(response.body).not.toHaveProperty("password");
  expect(response.body).not.toHaveProperty("password_hash");
});
});
