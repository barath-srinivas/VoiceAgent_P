export class BookingCodeExhaustedError extends Error {
  constructor() {
    super("Unable to generate a unique booking code after maximum attempts");
    this.name = "BookingCodeExhaustedError";
  }
}
