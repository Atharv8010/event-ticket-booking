import type { Event } from "./event";

export interface Booking {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: "CONFIRMED" | "CANCELLED";
  event?: Event;
}