import pool from "../../src/config/db";

interface CreateBookingInput {
  userId: number;
  eventId: number;
  tickets?: number;
  totalPrice?: number;
  status?: "CONFIRMED" | "CANCELLED";
  bookedAt?: Date | string;
}

export async function createBooking(input: CreateBookingInput) {
  const result = await pool.query(
    `INSERT INTO bookings (user_id, event_id, tickets, total_price, status, booked_at)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      input.userId,
      input.eventId,
      input.tickets ?? 1,
      input.totalPrice ?? 50,
      input.status ?? "CONFIRMED",
      input.bookedAt ?? new Date(),
    ]
  );

  return result.rows[0];
}