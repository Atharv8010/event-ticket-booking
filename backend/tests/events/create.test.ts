import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

describe("POST /api/events", () => {
  const app = createApp();

  let adminToken: string;
  let userToken: string;

  const validPayload = {
    eventCode: "CONC-001",
    name: "Rock Night",
    venue: "City Arena",
    category: "concert",
    dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 50,
    availableSeats: 100,
  };

  beforeEach(async () => {
    await clearTables();
    const admin = await createUser({ email: "admin@example.com", role: "admin" });
    const user = await createUser({ email: "user@example.com", role: "user" });
    adminToken = generateToken({ id: admin.id, role: "admin" });
    userToken = generateToken({ id: user.id, role: "user" });
  });

  afterAll(async () => {
    await pool.end();
  });

  const post = (payload: object, token: string = adminToken) =>
    request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send(payload);

  it("lets an admin create an event and returns 201 with its details", async () => {
    const res = await post(validPayload);

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body).toMatchObject({
      eventCode: "CONC-001",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      ticketPrice: 50, // NUMERIC comes back from pg as a string: convert to a number
      availableSeats: 100,
    });
    expect(new Date(res.body.dateTime).toISOString()).toBe(validPayload.dateTime);
  });

  it("saves the event in the database", async () => {
    await post(validPayload);

    const result = await pool.query(
      "SELECT * FROM events WHERE event_code = $1",
      ["CONC-001"]
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].available_seats).toBe(100);
  });

  it("returns 409 when the event code already exists", async () => {
    await createEvent({ eventCode: "CONC-001" });

    const res = await post(validPayload);

    expect(res.status).toBe(409);
    expect(res.body.message).toBeDefined();

    const count = await pool.query("SELECT COUNT(*) FROM events");
    expect(Number(count.rows[0].count)).toBe(1);
  });

  it.each([
    "eventCode",
    "name",
    "venue",
    "category",
    "dateTime",
    "ticketPrice",
    "availableSeats",
  ])("returns 400 when %s is missing", async (field) => {
    const payload: Record<string, unknown> = { ...validPayload };
    delete payload[field];

    const res = await post(payload);

    expect(res.status).toBe(400);
  });

  it("returns 400 for a category outside the allowed list", async () => {
    const res = await post({ ...validPayload, category: "festival" });

    expect(res.status).toBe(400);
  });

  it("returns 400 for a negative ticket price", async () => {
    const res = await post({ ...validPayload, ticketPrice: -5 });

    expect(res.status).toBe(400);
  });

  it.each([-1, 1.5, "ten"])(
    "returns 400 when availableSeats is %p",
    async (seats) => {
      const res = await post({ ...validPayload, availableSeats: seats });

      expect(res.status).toBe(400);
    }
  );

  it("returns 400 for an invalid date", async () => {
    const res = await post({ ...validPayload, dateTime: "not-a-date" });

    expect(res.status).toBe(400);
  });

  it("returns 403 when a normal user tries to create an event", async () => {
    const res = await post(validPayload, userToken);

    expect(res.status).toBe(403);
  });

  it("returns 401 when no token is sent", async () => {
    const res = await request(app).post("/api/events").send(validPayload);

    expect(res.status).toBe(401);
  });
});