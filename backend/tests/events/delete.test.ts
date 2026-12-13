import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

describe("DELETE /api/events/:id", () => {
  const app = createApp();

  let adminToken: string;
  let userToken: string;
  let userId: number;

  beforeEach(async () => {
    await clearTables();
    const admin = await createUser({ email: "admin@example.com", role: "admin" });
    const user = await createUser({ email: "user@example.com", role: "user" });
    userId = user.id;
    adminToken = generateToken({ id: admin.id, role: "admin" });
    userToken = generateToken({ id: user.id, role: "user" });
  });

  afterAll(async () => {
    await pool.end();
  });

  const del = (id: number | string, token: string = adminToken) =>
    request(app)
      .delete(`/api/events/${id}`)
      .set("Authorization", `Bearer ${token}`);

  const eventExists = async (id: number) => {
    const result = await pool.query("SELECT 1 FROM events WHERE id = $1", [id]);
    return result.rows.length === 1;
  };

  it("deletes an event with no bookings and returns 204", async () => {
    const event = await createEvent();

    const res = await del(event.id);

    expect(res.status).toBe(204);
    expect(await eventExists(event.id)).toBe(false);
  });

  it("returns 404 for an event that does not exist", async () => {
    const res = await del(99999);

    expect(res.status).toBe(404);
  });

  it("returns 409 and keeps the event when it has bookings", async () => {
    const event = await createEvent();
    await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, 1, 50, 'CONFIRMED')`,
      [userId, event.id]
    );

    const res = await del(event.id);

    expect(res.status).toBe(409);
    expect(res.body.message).toBeDefined();
    expect(await eventExists(event.id)).toBe(true);
  });

  it("returns 400 for a non-numeric id", async () => {
    const res = await del("abc");

    expect(res.status).toBe(400);
  });

  it("returns 403 when a normal user tries to delete", async () => {
    const event = await createEvent();

    const res = await del(event.id, userToken);

    expect(res.status).toBe(403);
    expect(await eventExists(event.id)).toBe(true);
  });

  it("returns 401 when no token is sent", async () => {
    const event = await createEvent();

    const res = await request(app).delete(`/api/events/${event.id}`);

    expect(res.status).toBe(401);
  });
});