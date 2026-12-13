export class EventHasBookingsError extends Error {
  constructor() {
    super("Event has bookings and cannot be deleted");
    this.name = "EventHasBookingsError";
    Object.setPrototypeOf(this, EventHasBookingsError.prototype);
  }
}