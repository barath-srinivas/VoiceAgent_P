import { ConversationState } from "@voice-agent/shared";
import type { CalendarSlotService } from "../../calendar/calendar-slot.service.js";
import {
  TransitionAction,
  type StateHandler,
} from "../state-handler.interface.js";

export class AvailQueryHandler implements StateHandler {
  readonly state = ConversationState.AVAIL_QUERY;

  parseInput() {
    return { action: TransitionAction.ADVANCE };
  }

  buildPrompt() {
    return { text: "Let me check advisor availability windows in IST." };
  }
}

export class AvailPresentHandler implements StateHandler {
  readonly state = ConversationState.AVAIL_PRESENT;

  constructor(private calendar: CalendarSlotService) {}

  parseInput() {
    return { action: TransitionAction.STAY };
  }

  buildPrompt() {
    const windows = this.calendar.getAvailabilityWindows();
    const text = windows.map((window) => window.label).join(". ");

    return {
      text: `Advisor availability windows in IST: ${text}. Would you like to book an appointment?`,
    };
  }
}
