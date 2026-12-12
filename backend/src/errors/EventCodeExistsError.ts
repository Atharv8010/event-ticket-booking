export class EventCodeExistsError extends Error {
  constructor() {
    super("Event code already exists");
    this.name = "EventCodeExistsError";
    Object.setPrototypeOf(this, EventCodeExistsError.prototype);
  }
}