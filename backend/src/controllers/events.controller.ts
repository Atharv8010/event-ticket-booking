import { Request, Response } from "express";
import { createEvent, listUpcomingEvents } from "../services/events.service";
import { EventCodeExistsError } from "../errors/EventCodeExistsError";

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