import { Request, Response } from "express";
import { createEvent, listUpcomingEvents, updateEvent, addSeats } from "../services/events.service";
import { EventCodeExistsError } from "../errors/EventCodeExistsError";
import { EventNotFoundError } from "../errors/EventNotFoundError";
import { deleteEvent } from "../services/events.service";
import { EventHasBookingsError } from "../errors/EventHasBookingsError";
import { EventSearchFilters } from "../types/event";
import { searchUpcomingEvents } from "../services/events.service";

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

function validateNewEvent(body: any): string | null {
  const {
    eventCode,
    name,
    venue,
    category,
    dateTime,
    ticketPrice,
    availableSeats,
  } = body;

  if (
    !eventCode ||
    !name ||
    !venue ||
    !category ||
    dateTime === undefined ||
    ticketPrice === undefined ||
    availableSeats === undefined
  ) {
    return "All fields are required";
  }

  if (
    typeof eventCode !== "string" ||
    typeof name !== "string" ||
    typeof venue !== "string" ||
    typeof category !== "string" ||
    typeof dateTime !== "string"
  ) {
    return "Invalid field types";
  }

  if (!CATEGORIES.includes(category)) {
    return "Invalid category";
  }

  if (Number.isNaN(new Date(dateTime).getTime())) {
    return "Invalid date";
  }

  if (
    typeof ticketPrice !== "number" ||
    !Number.isFinite(ticketPrice) ||
    ticketPrice < 0
  ) {
    return "Invalid ticket price";
  }

  if (
    typeof availableSeats !== "number" ||
    !Number.isInteger(availableSeats) ||
    availableSeats < 0
  ) {
    return "Invalid available seats";
  }

  return null;
}

export async function createEventController(req: Request, res: Response) {
  const validationError = validateNewEvent(req.body);

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  try {
    const event = await createEvent({
      ...req.body,
      eventCode: req.body.eventCode.trim(),
      name: req.body.name.trim(),
      venue: req.body.venue.trim(),
      dateTime: new Date(req.body.dateTime),
    });

    return res.status(201).json(event);
  } catch (error) {
    if (error instanceof EventCodeExistsError) {
      return res.status(409).json({ message: error.message });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}
export async function listEventsController(
  _req: Request,
  res: Response
) {
  try {
    const events = await listUpcomingEvents();
    return res.status(200).json(events);
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
    });
  }
}
export async function updateEventController(
  req: Request,
  res: Response
) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  const allowedFields = [
    "eventCode",
    "name",
    "venue",
    "category",
    "dateTime",
    "ticketPrice",
  ];

  const fields: any = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      fields[field] = req.body[field];
    }
  }

  if (Object.keys(fields).length === 0) {
    return res.status(400).json({ message: "No valid fields provided" });
  }

  if (
    ["eventCode", "name", "venue"].some(
      (field) =>
        fields[field] !== undefined &&
        (typeof fields[field] !== "string" || !fields[field].trim())
    )
  ) {
    return res.status(400).json({ message: "Invalid text field" });
  }

  if (
    fields.category !== undefined &&
    !CATEGORIES.includes(fields.category)
  ) {
    return res.status(400).json({ message: "Invalid category" });
  }

  if (
    fields.ticketPrice !== undefined &&
    (typeof fields.ticketPrice !== "number" ||
      !Number.isFinite(fields.ticketPrice) ||
      fields.ticketPrice < 0)
  ) {
    return res.status(400).json({ message: "Invalid ticket price" });
  }

  if (fields.dateTime !== undefined) {
    if (
      typeof fields.dateTime !== "string" ||
      Number.isNaN(new Date(fields.dateTime).getTime())
    ) {
      return res.status(400).json({ message: "Invalid date" });
    }

    fields.dateTime = new Date(fields.dateTime);
  }

  for (const field of ["eventCode", "name", "venue"]) {
    if (fields[field] !== undefined) {
      fields[field] = fields[field].trim();
    }
  }

  try {
    const event = await updateEvent(id, fields);
    return res.status(200).json(event);
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return res.status(404).json({ message: error.message });
    }

    if (error instanceof EventCodeExistsError) {
      return res.status(409).json({ message: error.message });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}
export async function deleteEventController(req: Request, res: Response) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  try {
    await deleteEvent(id);
    return res.status(204).send();
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return res.status(404).json({ message: error.message });
    }

    if (error instanceof EventHasBookingsError) {
      return res.status(409).json({ message: error.message });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function addSeatsController(req: Request, res: Response) {
  const id = Number(req.params.id);
  const seats = req.body?.seats;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  if (!Number.isInteger(seats) || seats < 1) {
    return res.status(400).json({ message: "Invalid seat count" });
  }

  try {
    const updated = await addSeats(id, seats);
    return res.status(200).json(updated);
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return res.status(404).json({ message: error.message });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}

function parseSearchQuery(
  query: any
): { filters?: EventSearchFilters; error?: string } {
  const filters: EventSearchFilters = {};

  if (query.category !== undefined) {
    if (!CATEGORIES.includes(query.category)) {
      return { error: "Invalid category" };
    }
    filters.category = query.category;
  }

  if (query.startDate !== undefined) {
    if (Number.isNaN(Date.parse(query.startDate))) {
      return { error: "Invalid start date" };
    }
    filters.startDate = query.startDate;
  }

  if (query.endDate !== undefined) {
    if (Number.isNaN(Date.parse(query.endDate))) {
      return { error: "Invalid end date" };
    }
    filters.endDate = query.endDate;
  }

  if (query.minPrice !== undefined) {
    const price = Number(query.minPrice);
    if (!Number.isFinite(price) || price < 0) {
      return { error: "Invalid minimum price" };
    }
    filters.minPrice = price;
  }

  if (query.maxPrice !== undefined) {
    const price = Number(query.maxPrice);
    if (!Number.isFinite(price) || price < 0) {
      return { error: "Invalid maximum price" };
    }
    filters.maxPrice = price;
  }

  if (filters.startDate && filters.endDate &&
      Date.parse(filters.startDate) > Date.parse(filters.endDate)) {
    return { error: "Start date cannot be after end date" };
  }

  if (filters.minPrice !== undefined && filters.maxPrice !== undefined &&
      filters.minPrice > filters.maxPrice) {
    return { error: "Minimum price cannot exceed maximum price" };
  }

  if (typeof query.name === "string") {
    const name = query.name.trim();
    if (name) filters.name = name;
  }

  if (typeof query.venue === "string") {
    const venue = query.venue.trim();
    if (venue) filters.venue = venue;
  }

  return { filters };
}

export async function searchEventsController(req: Request, res: Response) {
  const { filters, error } = parseSearchQuery(req.query);

  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const events = await searchUpcomingEvents(filters!);
    return res.status(200).json(events);
  } catch {
    return res.status(500).json({ message: "Internal server error" });
  }
}