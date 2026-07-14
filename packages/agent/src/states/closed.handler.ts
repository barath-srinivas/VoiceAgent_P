import { ConversationState, type CallSession } from "@voice-agent/shared";
import {
  TransitionAction,
  type StateHandler,
} from "./state-handler.interface.js";

export class ClosedHandler implements StateHandler {
  readonly state = ConversationState.CLOSED;

  parseInput() {
    return { action: TransitionAction.STAY };
  }

  buildPrompt(session: CallSession) {
    if (session.metadata.rescheduleComplete) {
      return {
        text: `Your booking has been rescheduled to ${session.metadata.rescheduleComplete}. Remember, all times are in IST.`,
      };
    }

    if (session.metadata.cancelComplete) {
      return {
        text: `Your tentative booking ${session.bookingCode} has been cancelled. You can book a new appointment anytime.`,
      };
    }

    if (session.metadata.cancelKept) {
      return {
        text: "Your booking has been kept. Let me know if you need anything else.",
      };
    }

    return {
      text: "This request is complete. You can start a new booking or ask about availability anytime.",
    };
  }
}
