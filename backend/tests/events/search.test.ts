import request from "supertest";
import { createApp } from "../../src/app";
import pool from "../../src/config/db";
import { clearTables } from "../helpers/db";
import { createUser } from "../helpers/users";
import { createEvent } from "../helpers/events";
import { generateToken } from "../helpers/tokens";

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number) => new Date(Date.now() + days * DAY);

describe("GET /api/events/search", () => {
  const app = createApp();

  let token: string;

  beforeEach(async () => {
    await clearTables();
    const user = await createUser({ email: "user@example.com" });
    token = generateToken({ id: user.id, role: "user" });
  });

  afterAll(async () => {
    await pool.end();
  });

  const search = (query: Record<string, string> = {}, authToken: string = token) =>
    request(app)
      .get("/api/events/search")
      .query(query)
      .set("Authorization", `Bearer ${authToken}`);

  const codes = (res: request.Response) => res.body.map((e: any) => e.eventCode);

  it("returns all upcoming events, soonest first, when no filter is given", async () => {
    await createEvent({ eventCode: "LATE", dateTime: daysFromNow(5) });
    await createEvent({ eventCode: "SOON", dateTime: daysFromNow(1) });

    const res = await search();

    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(["SOON", "LATE"]);
  });

  it("returns the event fields with a numeric price", async () => {
    await createEvent({ eventCode: "F-1", ticketPrice: 75.5, availableSeats: 20 });

    const res = await search();

    expect(res.body[0]).toMatchObject({
      eventCode: "F-1",
      ticketPrice: 75.5,
      availableSeats: 20,
    });
  });

  it("filters by name, partial and case-insensitive", async () => {
    await createEvent({ eventCode: "A", name: "Jazz Night" });
    await createEvent({ eventCode: "B", name: "Rock Festival" });

    const res = await search({ name: "jAzZ" });

    expect(codes(res)).toEqual(["A"]);
  });

  it("filters by venue, partial and case-insensitive", async () => {
    await createEvent({ eventCode: "A", venue: "City Arena" });
    await createEvent({ eventCode: "B", venue: "Blue Hall" });

    const res = await search({ venue: "arena" });

    expect(codes(res)).toEqual(["A"]);
  });

  it("filters by category", async () => {
    await createEvent({ eventCode: "A", category: "concert" });
    await createEvent({ eventCode: "B", category: "sports" });

    const res = await search({ category: "sports" });

    expect(codes(res)).toEqual(["B"]);
  });

  it("filters by a date range", async () => {
    await createEvent({ eventCode: "D2", dateTime: daysFromNow(2) });
    await createEvent({ eventCode: "D5", dateTime: daysFromNow(5) });
    await createEvent({ eventCode: "D10", dateTime: daysFromNow(10) });

    const res = await search({
      startDate: daysFromNow(3).toISOString(),
      endDate: daysFromNow(7).toISOString(),
    });

    expect(codes(res)).toEqual(["D5"]);
  });

  it("supports a start date only", async () => {
    await createEvent({ eventCode: "D2", dateTime: daysFromNow(2) });
    await createEvent({ eventCode: "D10", dateTime: daysFromNow(10) });

    const res = await search({ startDate: daysFromNow(5).toISOString() });

    expect(codes(res)).toEqual(["D10"]);
  });

  it("supports an end date only", async () => {
    await createEvent({ eventCode: "D2", dateTime: daysFromNow(2) });
    await createEvent({ eventCode: "D10", dateTime: daysFromNow(10) });

    const res = await search({ endDate: daysFromNow(5).toISOString() });

    expect(codes(res)).toEqual(["D2"]);
  });

  it("filters by a price range, inclusive at both ends", async () => {
    await createEvent({ eventCode: "P10", ticketPrice: 10 });
    await createEvent({ eventCode: "P50", ticketPrice: 50 });
    await createEvent({ eventCode: "P100", ticketPrice: 100 });
    await createEvent({ eventCode: "P200", ticketPrice: 200 });

    const res = await search({ minPrice: "50", maxPrice: "100" });

    expect(codes(res).sort()).toEqual(["P100", "P50"]);
  });

  it("supports a min price only and a max price only", async () => {
    await createEvent({ eventCode: "P10", ticketPrice: 10 });
    await createEvent({ eventCode: "P200", ticketPrice: 200 });

    const min = await search({ minPrice: "100" });
    const max = await search({ maxPrice: "100" });

    expect(codes(min)).toEqual(["P200"]);
    expect(codes(max)).toEqual(["P10"]);
  });

  it("combines all filters with AND", async () => {
    await createEvent({
      eventCode: "MATCH",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "concert",
      ticketPrice: 60,
      dateTime: daysFromNow(4),
    });
    await createEvent({
      eventCode: "WRONG-CAT",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "sports",
      ticketPrice: 60,
      dateTime: daysFromNow(4),
    });
    await createEvent({
      eventCode: "WRONG-PRICE",
      name: "Jazz Night",
      venue: "Blue Hall",
      category: "concert",
      ticketPrice: 500,
      dateTime: daysFromNow(4),
    });

    const res = await search({
      name: "jazz",
      venue: "blue",
      category: "concert",
      minPrice: "10",
      maxPrice: "100",
      startDate: daysFromNow(1).toISOString(),
      endDate: daysFromNow(9).toISOString(),
    });

    expect(codes(res)).toEqual(["MATCH"]);
  });

  it("never returns past events, even when they match", async () => {
    await createEvent({ eventCode: "PAST", name: "Jazz Night", dateTime: daysFromNow(-2) });
    await createEvent({ eventCode: "FUTURE", name: "Jazz Night", dateTime: daysFromNow(2) });

    const res = await search({ name: "jazz" });

    expect(codes(res)).toEqual(["FUTURE"]);
  });

  it("returns an empty array when nothing matches", async () => {
    await createEvent({ name: "Jazz Night" });

    const res = await search({ name: "opera" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it.each([
    ["an unknown category", { category: "festival" }],
    ["an invalid start date", { startDate: "not-a-date" }],
    ["an invalid end date", { endDate: "not-a-date" }],
    ["a non-numeric min price", { minPrice: "abc" }],
    ["a negative min price", { minPrice: "-5" }],
    ["a non-numeric max price", { maxPrice: "abc" }],
  ])("returns 400 for %s", async (_label, query) => {
    const res = await search(query as Record<string, string>);

    expect(res.status).toBe(400);
    expect(res.body.message).toBeDefined();
  });

  it("returns 400 when the start date is after the end date", async () => {
    const res = await search({
      startDate: daysFromNow(9).toISOString(),
      endDate: daysFromNow(2).toISOString(),
    });

    expect(res.status).toBe(400);
  });

  it("returns 400 when the min price is above the max price", async () => {
    const res = await search({ minPrice: "100", maxPrice: "10" });

    expect(res.status).toBe(400);
  });

  it("returns 401 when no token is sent", async () => {
    const res = await request(app).get("/api/events/search");

    expect(res.status).toBe(401);
  });
});