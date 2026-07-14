export class SlotUnavailableError extends Error {
  constructor(slotId: string) {
    super(`Slot unavailable: ${slotId}`);
    this.name = "SlotUnavailableError";
  }
}

export class HoldNotFoundError extends Error {
  constructor(eventId: string) {
    super(`Calendar hold not found: ${eventId}`);
    this.name = "HoldNotFoundError";
  }
}
