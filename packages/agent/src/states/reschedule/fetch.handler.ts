import { ConversationState, TOPIC_LABELS, type CallSession } from "@voice-agent/shared";
import type { BookingRepository } from "@voice-agent/domain";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../state-handler.interface.js";

export class RescheduleFetchHandler implements StateHandler {
  readonly state = ConversationState.RESCHEDULE_FETCH;

  constructor(private repo: BookingRepository) {}

  parseInput(_input: string, session: CallSession): ParseResult {
    const code = session.bookingCode;
    if (!code) {
      return { action: TransitionAction.STAY };
    }

    const booking = this.repo.findByCode(code);
    if (!booking) {
      return { action: TransitionAction.REJECT };
    }

    return { action: TransitionAction.ADVANCE };
  }

  buildPrompt(session: CallSession) {
    const booking = session.bookingCode
      ? this.repo.findByCode(session.bookingCode)
      : null;

    if (!booking) {
      return {
        text: "I couldn't find that booking code. Please check the code and try again.",
      };
    }

    const slotLabel = booking.slot?.label ?? "your previous slot";
    return {
      text: `I found your booking for ${TOPIC_LABELS[booking.topic]} on ${slotLabel}. When would you like to reschedule to? All times are IST.`,
    };
  }
}
