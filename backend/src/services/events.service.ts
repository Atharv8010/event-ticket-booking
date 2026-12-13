import { insertEvent, findUpcoming } from "../repositories/event.repository";
import { EventCodeExistsError } from "../errors/EventCodeExistsError";
import { updateEventById } from "../repositories/event.repository";
import { EventNotFoundError } from "../errors/EventNotFoundError";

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