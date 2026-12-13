import pool from "../config/db";
import { Booking } from "../types/booking";
import { EventNotFoundError } from "../errors/EventNotFoundError";
import {
  NotEnoughSeatsError,
  EventAlreadyStartedError,
} from "../errors/bookingErrors";

function toBooking(row: any): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: Number(row.total_price),
    bookedAt: row.booked_at,
    status: row.status,
  };
}

export async function bookTickets(
  userId: number,
  eventId: number,
  tickets: number
): Promise<Booking> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1
       WHERE id = $2
         AND available_seats >= $1
         AND date_time > NOW()
       RETURNING ticket_price * $1::int AS total_price`,
      [tickets, eventId]
    );

    if (eventResult.rows.length === 0) {
      const checkResult = await client.query(
        "SELECT date_time FROM events WHERE id = $1",
        [eventId]
      );

      if (checkResult.rows.length === 0) {
        throw new EventNotFoundError();
      }

      if (new Date(checkResult.rows[0].date_time) <= new Date()) {
        throw new EventAlreadyStartedError();
      }

      throw new NotEnoughSeatsError();
    }

    const totalPrice = eventResult.rows[0].total_price;

    const bookingResult = await client.query(
      `INSERT INTO bookings
        (user_id, event_id, tickets, total_price, status)
       VALUES ($1, $2, $3, $4, 'CONFIRMED')
       RETURNING *`,
      [userId, eventId, tickets, totalPrice]
    );

    await client.query("COMMIT");

    return toBooking(bookingResult.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}