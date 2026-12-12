import "dotenv/config";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";
import { authenticate } from "../../src/middleware/authenticate";
import { requireAdmin } from "../../src/middleware/require.admin";
import { generateToken } from "../helpers/tokens";

// Small app with two dummy routes, just to exercise the middleware
function buildTestApp() {
  const app = express();

  app.get("/protected", authenticate, (req, res) => {
    res.status(200).json({ user: req.user });
  });

  app.get("/admin-only", authenticate, requireAdmin, (_req, res) => {
    res.status(200).json({ ok: true });
  });

  return app;
}

describe("auth middleware", () => {
  const app = buildTestApp();

  describe("authenticate", () => {
    it("returns 401 when no token is sent", async () => {
      const res = await request(app).get("/protected");

      expect(res.status).toBe(401);
    });

    it("returns 401 when the header is not in Bearer format", async () => {
      const token = generateToken({ id: 1, role: "user" });

      const res = await request(app)
        .get("/protected")
        .set("Authorization", token);

      expect(res.status).toBe(401);
    });

    it("returns 401 when the token is signed with a different secret", async () => {
      const forged = jwt.sign({ id: 1, role: "user" }, "wrong-secret");

      const res = await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${forged}`);

      expect(res.status).toBe(401);
    });

    it("returns 401 when the token is expired", async () => {
      const expired = generateToken({ id: 1, role: "user" }, { expiresIn: -10 });

      const res = await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${expired}`);

      expect(res.status).toBe(401);
    });

    it("allows a valid token and exposes the user id and role", async () => {
      const token = generateToken({ id: 7, role: "user" });

      const res = await request(app)
        .get("/protected")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({ id: 7, role: "user" });
    });
  });

  describe("requireAdmin", () => {
    it("returns 403 for a user role", async () => {
      const token = generateToken({ id: 1, role: "user" });

      const res = await request(app)
        .get("/admin-only")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(403);
    });

    it("allows an admin role", async () => {
      const token = generateToken({ id: 2, role: "admin" });

      const res = await request(app)
        .get("/admin-only")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
    });
  });
});