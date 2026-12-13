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