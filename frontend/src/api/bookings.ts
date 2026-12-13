import { api } from "./client";
import type { Booking } from "../types/booking";

export const bookTickets = (eventId: number, tickets: number) =>
  api<Booking>(`/api/events/${eventId}/book`, {
    method: "POST",
    body: JSON.stringify({ tickets }),
  });

export const getMyBookings = () =>
  api<Booking[]>("/api/bookings/me");

export const cancelBooking = (id: number) =>
  api<Booking>(`/api/bookings/${id}/cancel`, {
    method: "POST",
  });