export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password");
    this.name = "InvalidCredentialsError";
    // Keeps instanceof working if TS targets ES5
    Object.setPrototypeOf(this, InvalidCredentialsError.prototype);
  }
}