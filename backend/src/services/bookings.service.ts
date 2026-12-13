import { bookTickets } from "../repositories/booking.repository";
import { Booking } from "../types/booking";

export async function bookEventTickets(
  userId: number,
  eventId: number,
  tickets: number
): Promise<Booking> {
  return bookTickets(userId, eventId, tickets);
}