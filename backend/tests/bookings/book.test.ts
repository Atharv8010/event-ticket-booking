import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

describe("POST /api/events/:id/book", () => {
  const app = createApp();

  let userId: number;
  let token: string;

  beforeEach(async () => {
    await clearTables();
    const user = await createUser({ email: "user@example.com" });
    userId = user.id;
    token = generateToken({ id: user.id, role: "user" });
  });

  afterAll(async () => {
    await pool.end();
  });

  const book = (eventId: number, body: object, authToken: string = token) =>
    request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${authToken}`)
      .send(body);

  const seatsOf = async (eventId: number) => {
    const result = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [eventId]
    );
    return result.rows[0].available_seats as number;
  };

  const bookingCount = async () => {
    const result = await pool.query("SELECT COUNT(*) FROM bookings");
    return Number(result.rows[0].count);
  };

  it("books tickets and returns 201 with the booking details", async () => {
    const event = await createEvent({ ticketPrice: 25.5, availableSeats: 10 });

    const res = await book(event.id, { tickets: 3 });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.bookedAt).toBeDefined();
    expect(res.body).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 3,
      totalPrice: 76.5, // price x tickets, as a number
      status: "CONFIRMED",
    });
  });

  it("decreases the available seats by the ticket count", async () => {
    const event = await createEvent({ availableSeats: 10 });

    await book(event.id, { tickets: 4 });

    expect(await seatsOf(event.id)).toBe(6);
  });

  it("saves the booking in the database as confirmed", async () => {
    const event = await createEvent({ ticketPrice: 40, availableSeats: 5 });

    await book(event.id, { tickets: 2 });

    const result = await pool.query("SELECT * FROM bookings");
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      user_id: userId,
      event_id: event.id,
      tickets: 2,
      status: "CONFIRMED",
    });
    expect(Number(result.rows[0].total_price)).toBe(80);
  });

  it("keeps the booked total when the event price changes later", async () => {
    const event = await createEvent({ ticketPrice: 50, availableSeats: 10 });
    await book(event.id, { tickets: 2 });

    await pool.query("UPDATE events SET ticket_price = 999 WHERE id = $1", [
      event.id,
    ]);

    const result = await pool.query("SELECT total_price FROM bookings");
    expect(Number(result.rows[0].total_price)).toBe(100);
  });

  it.each([0, -1, 1.5, "two", null, undefined])(
    "returns 400 and keeps seats unchanged when tickets is %p",
    async (tickets) => {
      const event = await createEvent({ availableSeats: 10 });

      const res = await book(event.id, { tickets });

      expect(res.status).toBe(400);
      expect(await seatsOf(event.id)).toBe(10);
      expect(await bookingCount()).toBe(0);
    }
  );

  it("returns 409 and keeps seats unchanged when tickets exceed the seats left", async () => {
    const event = await createEvent({ availableSeats: 3 });

    const res = await book(event.id, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.message).toBeDefined();
    expect(await seatsOf(event.id)).toBe(3);
    expect(await bookingCount()).toBe(0);
  });

  it("returns 400 when the event has already started", async () => {
    const event = await createEvent({
      dateTime: daysFromNow(-1),
      availableSeats: 10,
    });

    const res = await book(event.id, { tickets: 1 });

    expect(res.status).toBe(400);
    expect(await seatsOf(event.id)).toBe(10);
    expect(await bookingCount()).toBe(0);
  });

  it("returns 404 for an event that does not exist", async () => {
    const res = await book(99999, { tickets: 1 });

    expect(res.status).toBe(404);
  });

  it("returns 401 when no token is sent", async () => {
    const event = await createEvent();

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .send({ tickets: 1 });

    expect(res.status).toBe(401);
  });

  it("never oversells when two users book the last seats at the same time", async () => {
    const event = await createEvent({ availableSeats: 2 });
    const other = await createUser({ email: "other@example.com" });
    const otherToken = generateToken({ id: other.id, role: "user" });

    const [first, second] = await Promise.all([
      book(event.id, { tickets: 2 }, token),
      book(event.id, { tickets: 2 }, otherToken),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    expect(await seatsOf(event.id)).toBe(0);
    expect(await bookingCount()).toBe(1);
  });
});