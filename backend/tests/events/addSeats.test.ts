import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

describe("POST /api/events/:id/add-seats", () => {
  const app = createApp();

  let adminToken: string;
  let userToken: string;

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

  const addSeats = (id: number, body: object, token: string = adminToken) =>
    request(app)
      .post(`/api/events/${id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send(body);

  const seatsOf = async (id: number) => {
    const result = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [id]
    );
    return result.rows[0].available_seats as number;
  };

  it("adds seats and returns 200 with the updated event", async () => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await addSeats(event.id, { seats: 5 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, availableSeats: 15 });
  });

  it("saves the new seat count in the database", async () => {
    const event = await createEvent({ availableSeats: 10 });

    await addSeats(event.id, { seats: 50 });

    expect(await seatsOf(event.id)).toBe(60);
  });

  it("makes a sold-out event bookable again", async () => {
    const event = await createEvent({ availableSeats: 0 });

    await addSeats(event.id, { seats: 3 });

    expect(await seatsOf(event.id)).toBe(3);
  });

  it.each([0, -5, 1.5, "ten", null, undefined])(
    "returns 400 and keeps seats unchanged when seats is %p",
    async (seats) => {
      const event = await createEvent({ availableSeats: 10 });

      const res = await addSeats(event.id, { seats });

      expect(res.status).toBe(400);
      expect(await seatsOf(event.id)).toBe(10);
    }
  );

  it("returns 404 for an event that does not exist", async () => {
    const res = await addSeats(99999, { seats: 5 });

    expect(res.status).toBe(404);
  });

  it("returns 403 when a normal user tries to add seats", async () => {
    const event = await createEvent({ availableSeats: 10 });

    const res = await addSeats(event.id, { seats: 5 }, userToken);

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it("returns 401 when no token is sent", async () => {
    const event = await createEvent();

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .send({ seats: 5 });

    expect(res.status).toBe(401);
  });

  it("adds correctly when two admins add seats at the same time", async () => {
    const event = await createEvent({ availableSeats: 10 });

    await Promise.all([
      addSeats(event.id, { seats: 5 }),
      addSeats(event.id, { seats: 7 }),
    ]);

    expect(await seatsOf(event.id)).toBe(22);
  });
});