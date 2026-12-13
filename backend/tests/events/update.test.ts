import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

describe("PUT /api/events/:id", () => {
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

  const put = (id: number, body: object, token: string = adminToken) =>
    request(app)
      .put(`/api/events/${id}`)
      .set("Authorization", `Bearer ${token}`)
      .send(body);

  it("updates an event and returns 200 with the new details", async () => {
    const event = await createEvent({ eventCode: "OLD-1", name: "Old Name" });

    const res = await put(event.id, {
      name: "New Name",
      venue: "New Venue",
      ticketPrice: 99,
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: event.id,
      name: "New Name",
      venue: "New Venue",
      ticketPrice: 99,
    });
  });

  it("saves the changes in the database", async () => {
    const event = await createEvent({ name: "Before" });

    await put(event.id, { name: "After", category: "sports" });

    const result = await pool.query("SELECT * FROM events WHERE id = $1", [event.id]);
    expect(result.rows[0].name).toBe("After");
    expect(result.rows[0].category).toBe("sports");
  });

  it("keeps the fields that were not sent", async () => {
    const event = await createEvent({
      eventCode: "KEEP-1",
      venue: "Same Venue",
      ticketPrice: 40,
    });

    const res = await put(event.id, { name: "Only Name Changes" });

    expect(res.body).toMatchObject({
      eventCode: "KEEP-1",
      venue: "Same Venue",
      ticketPrice: 40,
      name: "Only Name Changes",
    });
  });

  it("allows an event to keep its own event code", async () => {
    const event = await createEvent({ eventCode: "SELF-1" });

    const res = await put(event.id, { eventCode: "SELF-1", name: "Renamed" });

    expect(res.status).toBe(200);
  });

  it("returns 409 when the event code belongs to another event", async () => {
    await createEvent({ eventCode: "TAKEN" });
    const event = await createEvent({ eventCode: "MINE" });

    const res = await put(event.id, { eventCode: "TAKEN" });

    expect(res.status).toBe(409);
    expect(res.body.message).toBeDefined();

    const result = await pool.query("SELECT event_code FROM events WHERE id = $1", [
      event.id,
    ]);
    expect(result.rows[0].event_code).toBe("MINE");
  });

  it("returns 404 for an event that does not exist", async () => {
    const res = await put(99999, { name: "Nope" });

    expect(res.status).toBe(404);
  });

  it.each([
    ["an invalid category", { category: "festival" }],
    ["a negative price", { ticketPrice: -1 }],
    ["an invalid date", { dateTime: "not-a-date" }],
    ["an empty body", {}],
  ])("returns 400 for %s", async (_label, body) => {
    const event = await createEvent();

    const res = await put(event.id, body);

    expect(res.status).toBe(400);
  });

  it("ignores availableSeats (seats change only through add-seats)", async () => {
    const event = await createEvent({ availableSeats: 10 });

    await put(event.id, { name: "Seats Test", availableSeats: 500 });

    const result = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [event.id]
    );
    expect(result.rows[0].available_seats).toBe(10);
  });

  it("does not change the total price of existing bookings", async () => {
    const event = await createEvent({ ticketPrice: 50 });
    await pool.query(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, 2, 100, 'CONFIRMED')`,
      [userId, event.id]
    );

    await put(event.id, { ticketPrice: 500 });

    const result = await pool.query("SELECT total_price FROM bookings");
    expect(Number(result.rows[0].total_price)).toBe(100);
  });

  it("returns 403 when a normal user tries to update", async () => {
    const event = await createEvent();

    const res = await put(event.id, { name: "Hacked" }, userToken);

    expect(res.status).toBe(403);
  });

  it("returns 401 when no token is sent", async () => {
    const event = await createEvent();

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .send({ name: "No Token" });

    expect(res.status).toBe(401);
  });
});