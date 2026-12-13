import { api } from "./client";
import type { Event } from "../types/event";

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  availableSeats?: number;
}

export const getEvents = () => api<Event[]>("/api/events");

export const searchEvents = (filters: Record<string, string>) =>
  api<Event[]>(`/api/events/search?${new URLSearchParams(filters)}`);

export const createEvent = (data: EventInput) =>
  api<Event>("/api/events", { method: "POST", body: JSON.stringify(data) });

export const updateEvent = (id: number, data: Partial<EventInput>) =>
  api<Event>(`/api/events/${id}`, { method: "PUT", body: JSON.stringify(data) });

export const deleteEvent = (id: number) =>
  api<void>(`/api/events/${id}`, { method: "DELETE" });

export const addSeats = (id: number, seats: number) =>
  api<Event>(`/api/events/${id}/add-seats`, {
    method: "POST",
    body: JSON.stringify({ seats }),
  });