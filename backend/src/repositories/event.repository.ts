import pool from "../config/db";
import { Event, EventSearchFilters } from "../types/event";

interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  availableSeats: number;
}

export async function insertEvent(event: EventInput) {
  const result = await pool.query(
    `INSERT INTO events
      (event_code, name, venue, category, date_time, ticket_price, available_seats)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      event.eventCode,
      event.name,
      event.venue,
      event.category,
      event.dateTime,
      event.ticketPrice,
      event.availableSeats,
    ]
  );

  const row = result.rows[0];

  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: Number(row.ticket_price),
    availableSeats: row.available_seats,
  };
}
export async function findUpcoming() {
  const result = await pool.query(
    `SELECT *
     FROM events
     WHERE date_time > NOW()
     ORDER BY date_time ASC`
  );

  return result.rows.map((row) => ({
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: Number(row.ticket_price),
    availableSeats: row.available_seats,
  }));
}
interface EventUpdateFields {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
}

export async function updateEventById(
  id: number,
  fields: EventUpdateFields
) {
  const columnMap: Record<string, string> = {
    eventCode: "event_code",
    name: "name",
    venue: "venue",
    category: "category",
    dateTime: "date_time",
    ticketPrice: "ticket_price",
  };

  const entries = Object.entries(fields);

  const values = entries.map(([key, value]) =>
    key === "dateTime" ? value : value
  );

  const setClause = entries
    .map(([key], index) => `${columnMap[key]} = $${index + 1}`)
    .join(", ");

  const result = await pool.query(
    `UPDATE events
     SET ${setClause}
     WHERE id = $${values.length + 1}
     RETURNING *`,
    [...values, id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];

  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: Number(row.ticket_price),
    availableSeats: row.available_seats,
  };
}
export async function deleteEventById(id: number): Promise<boolean> {
  const result = await pool.query(
    "DELETE FROM events WHERE id = $1 RETURNING id",
    [id]
  );

  return result.rows.length > 0;
}

export async function addSeatsById(id: number, seats: number) {
  const result = await pool.query(
    `UPDATE events
     SET available_seats = available_seats + $1
     WHERE id = $2
     RETURNING *`,
    [seats, id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  const row = result.rows[0];

  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: Number(row.ticket_price),
    availableSeats: row.available_seats,
  };
}

export async function searchEvents(
  filters: EventSearchFilters
): Promise<Event[]> { {
  const conditions: string[] = ["date_time > NOW()"];
  const values: (string | number)[] = [];

  if (filters.name) {
    values.push(`%${filters.name}%`);
    conditions.push(`name ILIKE $${values.length}`);
  }

  if (filters.venue) {
    values.push(`%${filters.venue}%`);
    conditions.push(`venue ILIKE $${values.length}`);
  }

  if (filters.category) {
    values.push(filters.category);
    conditions.push(`category = $${values.length}`);
  }

  if (filters.startDate) {
    values.push(filters.startDate);
    conditions.push(`date_time >= $${values.length}`);
  }

  if (filters.endDate) {
    values.push(filters.endDate);
    conditions.push(`date_time <= $${values.length}`);
  }

  if (filters.minPrice !== undefined) {
    values.push(filters.minPrice);
    conditions.push(`ticket_price >= $${values.length}`);
  }

  if (filters.maxPrice !== undefined) {
    values.push(filters.maxPrice);
    conditions.push(`ticket_price <= $${values.length}`);
  }

  const result = await pool.query(
    `SELECT * FROM events
     WHERE ${conditions.join(" AND ")}
     ORDER BY date_time ASC`,
    values
  );

  return result.rows.map((row) => ({
  id: row.id,
  eventCode: row.event_code,
  name: row.name,
  venue: row.venue,
  category: row.category,
  dateTime: row.date_time,
  ticketPrice: Number(row.ticket_price),
  availableSeats: row.available_seats,
}));
}
}