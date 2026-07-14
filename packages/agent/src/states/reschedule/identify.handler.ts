import { ConversationState } from "@voice-agent/shared";
import { extractBookingCode } from "@voice-agent/shared";
import { RESCHEDULE_IDENTIFY_PROMPT } from "../../intents/intent-handlers/reschedule.entry.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../state-handler.interface.js";

export class RescheduleIdentifyHandler implements StateHandler {
  readonly state = ConversationState.RESCHEDULE_IDENTIFY;

  parseInput(input: string): ParseResult {
    const code = extractBookingCode(input);
    if (!code) {
      return { action: TransitionAction.STAY };
    }

    return {
      action: TransitionAction.ADVANCE,
      patch: {
        bookingCode: code,
        metadata: { rescheduleCode: code },
      },
    };
  }

  buildPrompt() {
    return { text: RESCHEDULE_IDENTIFY_PROMPT };
  }
}
