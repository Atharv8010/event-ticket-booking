import pool from "../config/db";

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