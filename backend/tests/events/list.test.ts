import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

describe("GET /api/events", () => {
  const app = createApp();

  let userToken: string;
  let adminToken: string;

  beforeEach(async () => {
    await clearTables();
    const user = await createUser({ email: "user@example.com", role: "user" });
    const admin = await createUser({ email: "admin@example.com", role: "admin" });
    userToken = generateToken({ id: user.id, role: "user" });
    adminToken = generateToken({ id: admin.id, role: "admin" });
  });

  afterAll(async () => {
    await pool.end();
  });

  const list = (token: string = userToken) =>
    request(app).get("/api/events").set("Authorization", `Bearer ${token}`);

  it("returns 200 and an array for a logged-in user", async () => {
    const res = await list();

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("lets an admin list events too", async () => {
    const res = await list(adminToken);

    expect(res.status).toBe(200);
  });

  it("returns upcoming events with the correct fields and a numeric price", async () => {
    const event = await createEvent({
      eventCode: "UP-1",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "concert",
      dateTime: daysFromNow(3),
      ticketPrice: 75.5,
      availableSeats: 20,
    });

    const res = await list();

    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({
      id: event.id,
      eventCode: "UP-1",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "concert",
      ticketPrice: 75.5,
      availableSeats: 20,
    });
    expect(res.body[0].dateTime).toBeDefined();
  });

  it("excludes events that already happened", async () => {
    await createEvent({ eventCode: "PAST", dateTime: daysFromNow(-1) });
    await createEvent({ eventCode: "FUTURE", dateTime: daysFromNow(2) });

    const res = await list();

    expect(res.body.map((e: any) => e.eventCode)).toEqual(["FUTURE"]);
  });

  it("sorts events by date, soonest first", async () => {
    await createEvent({ eventCode: "LATE", dateTime: daysFromNow(5) });
    await createEvent({ eventCode: "SOON", dateTime: daysFromNow(1) });
    await createEvent({ eventCode: "MID", dateTime: daysFromNow(3) });

    const res = await list();

    expect(res.body.map((e: any) => e.eventCode)).toEqual(["SOON", "MID", "LATE"]);
  });

  it("still lists sold-out events", async () => {
    await createEvent({ eventCode: "SOLD", availableSeats: 0 });

    const res = await list();

    expect(res.body).toHaveLength(1);
    expect(res.body[0].availableSeats).toBe(0);
  });

  it("returns an empty array when there are no upcoming events", async () => {
    const res = await list();

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("returns 401 when no token is sent", async () => {
    const res = await request(app).get("/api/events");

    expect(res.status).toBe(401);
  });
});