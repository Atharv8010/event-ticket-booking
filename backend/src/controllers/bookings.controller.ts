import { Request, Response } from "express";
import { bookEventTickets } from "../services/bookings.service";
import { EventNotFoundError } from "../errors/EventNotFoundError";
import {
  NotEnoughSeatsError,
  EventAlreadyStartedError,
} from "../errors/bookingErrors";

export async function bookTicketsController(req: Request, res: Response) {
  const eventId = Number(req.params.id);
  const tickets = req.body?.tickets;

  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  if (!Number.isInteger(tickets) || tickets < 1) {
    return res.status(400).json({ message: "Invalid ticket count" });
  }

  try {
    const userId = req.user!.id;
    const booking = await bookEventTickets(userId, eventId, tickets);

    return res.status(201).json(booking);
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      return res.status(404).json({ message: error.message });
    }

    if (error instanceof NotEnoughSeatsError) {
      return res.status(409).json({ message: error.message });
    }

    if (error instanceof EventAlreadyStartedError) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}