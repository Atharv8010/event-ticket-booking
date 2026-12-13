import { Request, Response } from "express";
import { bookEventTickets, listMyBookings } from "../services/bookings.service";
import { EventNotFoundError } from "../errors/EventNotFoundError";
import {
  BookingNotFoundError,
  NotBookingOwnerError,
  BookingAlreadyCancelledError,
  EventAlreadyStartedError,
  NotEnoughSeatsError,
} from "../errors/bookingErrors";
import { cancelBooking } from "../services/bookings.service";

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

export async function myBookingsController(req: Request, res: Response) {
  try {
    const userId = req.user!.id;
    const bookings = await listMyBookings(userId);

    return res.status(200).json(bookings);
  } catch (error) {
    return res.status(500).json({ message: "Internal server error" });
  }
}

export async function cancelBookingController(req: Request, res: Response) {
  const bookingId = Number(req.params.id);

  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({ message: "Invalid booking ID" });
  }

  try {
    const userId = req.user!.id;
    const booking = await cancelBooking(userId, bookingId);

    return res.status(200).json(booking);
  } catch (error) {
    if (error instanceof BookingNotFoundError) {
      return res.status(404).json({ message: error.message });
    }

    if (error instanceof NotBookingOwnerError) {
      return res.status(403).json({ message: error.message });
    }

    if (error instanceof BookingAlreadyCancelledError) {
      return res.status(409).json({ message: error.message });
    }

    if (error instanceof EventAlreadyStartedError) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({ message: "Internal server error" });
  }
}