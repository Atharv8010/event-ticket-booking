import pool from "../../src/config/db";

interface CreateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date | string;
  ticketPrice?: number;
  availableSeats?: number;
}

export async function createEvent(input: CreateEventInput = {}) {
  const sevenDaysAhead = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const result = await pool.query(
    `INSERT INTO events
       (event_code, name, venue, category, date_time, ticket_price, available_seats)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      input.eventCode ?? `EVT-${Math.random().toString(36).slice(2, 8)}`,
      input.name ?? "Test Event",
      input.venue ?? "Test Venue",
      input.category ?? "concert",
      input.dateTime ?? sevenDaysAhead,
      input.ticketPrice ?? 50,
      input.availableSeats ?? 100,
    ]
  );

  return result.rows[0];
}