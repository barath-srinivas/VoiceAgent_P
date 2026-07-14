import type { CallSession } from "@voice-agent/shared";
import type { BookingOrchestrator } from "./orchestrator.js";
import type { BookingResult } from "./types.js";

export class BookingService {
  constructor(private orchestrator: BookingOrchestrator) {}

  confirmBooking(session: CallSession): Promise<BookingResult> {
    return this.orchestrator.executeConfirm(session);
  }
}
