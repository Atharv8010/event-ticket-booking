import { api } from "./client";
import type { Event } from "../types/event";

export const getEvents = () =>
  api<Event[]>("/api/events");

export const searchEvents = (filters: Record<string, string>) =>
  api<Event[]>(`/api/events/search?${new URLSearchParams(filters)}`);