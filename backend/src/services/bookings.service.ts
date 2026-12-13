import { bookTickets } from "../repositories/booking.repository";
import { Booking } from "../types/booking";
import { findBookingsByUserId } from "../repositories/booking.repository";
import { BookingWithEvent } from "../types/booking";
import { cancelBookingById } from "../repositories/booking.repository";

export async function bookEventTickets(
  userId: number,
  eventId: number,
  tickets: number
): Promise<Booking> {
  return bookTickets(userId, eventId, tickets);
}

export async function listMyBookings(
  userId: number
): Promise<BookingWithEvent[]> {
  return findBookingsByUserId(userId);
}

export async function cancelBooking(
  userId: number,
  bookingId: number
): Promise<Booking> {
  return cancelBookingById(userId, bookingId);
}