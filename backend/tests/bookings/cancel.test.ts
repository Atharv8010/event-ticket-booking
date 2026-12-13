import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { createBooking } from "../helpers/bookings";
import { generateToken } from "../helpers/tokens";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

describe("POST /api/bookings/:id/cancel", () => {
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

  const cancel = (id: number | string, authToken: string = token) =>
    request(app)
      .post(`/api/bookings/${id}/cancel`)
      .set("Authorization", `Bearer ${authToken}`);

  const seatsOf = async (eventId: number) => {
    const result = await pool.query(
      "SELECT available_seats FROM events WHERE id = $1",
      [eventId]
    );
    return result.rows[0].available_seats as number;
  };

  const statusOf = async (bookingId: number) => {
    const result = await pool.query("SELECT status FROM bookings WHERE id = $1", [
      bookingId,
    ]);
    return result.rows[0].status as string;
  };

  it("cancels the booking and returns 200 with status CANCELLED", async () => {
    const event = await createEvent({ availableSeats: 7 });
    const booking = await createBooking({ userId, eventId: event.id, tickets: 3 });

    const res = await cancel(booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: booking.id,
      userId,
      eventId: event.id,
      tickets: 3,
      status: "CANCELLED",
    });
  });

  it("saves the cancelled status in the database", async () => {
    const event = await createEvent();
    const booking = await createBooking({ userId, eventId: event.id });

    await cancel(booking.id);

    expect(await statusOf(booking.id)).toBe("CANCELLED");
  });

  it("returns the tickets to the available seats", async () => {
    const event = await createEvent({ availableSeats: 7 });
    const booking = await createBooking({ userId, eventId: event.id, tickets: 3 });

    await cancel(booking.id);

    expect(await seatsOf(event.id)).toBe(10);
  });

  it("returns 409 when the booking is already cancelled, and restores seats only once", async () => {
    const event = await createEvent({ availableSeats: 7 });
    const booking = await createBooking({ userId, eventId: event.id, tickets: 3 });

    await cancel(booking.id);
    const second = await cancel(booking.id);

    expect(second.status).toBe(409);
    expect(second.body.message).toBeDefined();
    expect(await seatsOf(event.id)).toBe(10);
  });

  it("returns 403 when the booking belongs to another user", async () => {
    const other = await createUser({ email: "other@example.com" });
    const event = await createEvent({ availableSeats: 7 });
    const booking = await createBooking({
      userId: other.id,
      eventId: event.id,
      tickets: 3,
    });

    const res = await cancel(booking.id);

    expect(res.status).toBe(403);
    expect(await statusOf(booking.id)).toBe("CONFIRMED");
    expect(await seatsOf(event.id)).toBe(7);
  });

  it("returns 403 when an admin tries to cancel someone else's booking", async () => {
    const admin = await createUser({ email: "admin@example.com", role: "admin" });
    const adminToken = generateToken({ id: admin.id, role: "admin" });
    const event = await createEvent();
    const booking = await createBooking({ userId, eventId: event.id });

    const res = await cancel(booking.id, adminToken);

    expect(res.status).toBe(403);
    expect(await statusOf(booking.id)).toBe("CONFIRMED");
  });

  it("returns 400 and changes nothing when the event has already started", async () => {
    const event = await createEvent({
      dateTime: daysFromNow(-1),
      availableSeats: 7,
    });
    const booking = await createBooking({ userId, eventId: event.id, tickets: 3 });

    const res = await cancel(booking.id);

    expect(res.status).toBe(400);
    expect(await statusOf(booking.id)).toBe("CONFIRMED");
    expect(await seatsOf(event.id)).toBe(7);
  });

  it("returns 404 for a booking that does not exist", async () => {
    const res = await cancel(99999);

    expect(res.status).toBe(404);
  });

  it("returns 400 for a non-numeric booking id", async () => {
    const res = await cancel("abc");

    expect(res.status).toBe(400);
  });

  it("returns 401 when no token is sent", async () => {
    const event = await createEvent();
    const booking = await createBooking({ userId, eventId: event.id });

    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`);

    expect(res.status).toBe(401);
  });

  it("restores the seats only once when two cancels arrive at the same time", async () => {
    const event = await createEvent({ availableSeats: 7 });
    const booking = await createBooking({ userId, eventId: event.id, tickets: 3 });

    const [first, second] = await Promise.all([
      cancel(booking.id),
      cancel(booking.id),
    ]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });
});