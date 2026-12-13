export class NotEnoughSeatsError extends Error {
  constructor() {
    super("Not enough seats available");
    this.name = "NotEnoughSeatsError";
    Object.setPrototypeOf(this, NotEnoughSeatsError.prototype);
  }
}

export class EventAlreadyStartedError extends Error {
  constructor() {
    super("Event has already started");
    this.name = "EventAlreadyStartedError";
    Object.setPrototypeOf(this, EventAlreadyStartedError.prototype);
  }
}

export class BookingNotFoundError extends Error {
  constructor() {
    super("Booking not found");
    this.name = "BookingNotFoundError";
    Object.setPrototypeOf(this, BookingNotFoundError.prototype);
  }
}

export class NotBookingOwnerError extends Error {
  constructor() {
    super("You can only cancel your own bookings");
    this.name = "NotBookingOwnerError";
    Object.setPrototypeOf(this, NotBookingOwnerError.prototype);
  }
}

export class BookingAlreadyCancelledError extends Error {
  constructor() {
    super("Booking is already cancelled");
    this.name = "BookingAlreadyCancelledError";
    Object.setPrototypeOf(this, BookingAlreadyCancelledError.prototype);
  }
}