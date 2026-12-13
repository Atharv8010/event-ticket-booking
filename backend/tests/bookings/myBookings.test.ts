import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { createBooking } from "../helpers/bookings";
import { generateToken } from "../helpers/tokens";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY);

describe("GET /api/bookings/me", () => {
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

  const getMine = (authToken: string = token) =>
    request(app).get("/api/bookings/me").set("Authorization", `Bearer ${authToken}`);

  it("returns 200 and an array", async () => {
    const res = await getMine();

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("returns an empty array when the user has no bookings", async () => {
    const res = await getMine();

    expect(res.body).toEqual([]);
  });

  it("returns the booking details together with the event details", async () => {
    const event = await createEvent({
      eventCode: "MY-1",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "concert",
    });
    const booking = await createBooking({
      userId,
      eventId: event.id,
      tickets: 3,
      totalPrice: 150,
    });

    const res = await getMine();

    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      id: booking.id,
      userId,
      eventId: event.id,
      tickets: 3,
      totalPrice: 150,
      status: "CONFIRMED",
    });
    expect(res.body[0].bookedAt).toBeDefined();
    expect(res.body[0].event).toMatchObject({
      id: event.id,
      eventCode: "MY-1",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "concert",
    });
    expect(res.body[0].event.dateTime).toBeDefined();
  });

  it("returns only the bookings of the logged-in user", async () => {
    const other = await createUser({ email: "other@example.com" });
    const event = await createEvent();
    await createBooking({ userId, eventId: event.id });
    await createBooking({ userId: other.id, eventId: event.id });

    const res = await getMine();

    expect(res.body).toHaveLength(1);
    expect(res.body[0].userId).toBe(userId);
  });

  it("returns the newest booking first", async () => {
    const event = await createEvent();
    await createBooking({ userId, eventId: event.id, tickets: 1, bookedAt: daysAgo(3) });
    await createBooking({ userId, eventId: event.id, tickets: 2, bookedAt: daysAgo(1) });
    await createBooking({ userId, eventId: event.id, tickets: 3, bookedAt: daysAgo(2) });

    const res = await getMine();

    expect(res.body.map((b: any) => b.tickets)).toEqual([2, 3, 1]);
  });

  it("includes cancelled bookings with their status", async () => {
    const event = await createEvent();
    await createBooking({ userId, eventId: event.id, status: "CANCELLED" });

    const res = await getMine();

    expect(res.body).toHaveLength(1);
    expect(res.body[0].status).toBe("CANCELLED");
  });

  it("returns 401 when no token is sent", async () => {
    const res = await request(app).get("/api/bookings/me");

    expect(res.status).toBe(401);
  });
});