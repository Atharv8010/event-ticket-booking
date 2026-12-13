import { insertEvent, findUpcoming, updateEventById,deleteEventById,addSeatsById } from "../repositories/event.repository";
import { EventCodeExistsError } from "../errors/EventCodeExistsError";
import { EventNotFoundError } from "../errors/EventNotFoundError";
import { EventHasBookingsError } from "../errors/EventHasBookingsError";
import { Event as AppEvent, EventSearchFilters } from "../types/event";
import { searchEvents } from "../repositories/event.repository";

export async function createEvent(event: {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  availableSeats: number;
}) {
  try {
    return await insertEvent(event);
  } catch (error: any) {
    if (error.code === "23505") {
      throw new EventCodeExistsError();
    }

    throw error;
  }
}

export async function listUpcomingEvents() {
  return findUpcoming();
}
export async function updateEvent(
  id: number,
  fields: {
    eventCode?: string;
    name?: string;
    venue?: string;
    category?: string;
    dateTime?: Date;
    ticketPrice?: number;
  }
) {
  try {
    const updated = await updateEventById(id, fields);

    if (!updated) {
      throw new EventNotFoundError();
    }

    return updated;
  } catch (error: any) {
    if (error.code === "23505") {
      throw new EventCodeExistsError();
    }

    throw error;
  }
}
export async function deleteEvent(id: number): Promise<void> {
  try {
    const deleted = await deleteEventById(id);

    if (!deleted) {
      throw new EventNotFoundError();
    }
  } catch (error: any) {
    if (error.code === "23503") {
      throw new EventHasBookingsError();
    }

    throw error;
  }
}

export async function addSeats(
  id: number,
  seats: number
) {
  const updated = await addSeatsById(id, seats);

  if (!updated) {
    throw new EventNotFoundError();
  }

  return updated;
}

export async function searchUpcomingEvents(
  filters: EventSearchFilters
): Promise<AppEvent[]> {
  return searchEvents(filters);
}