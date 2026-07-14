import { ConversationState } from "@voice-agent/shared";
import { extractBookingCode } from "@voice-agent/shared";
import { CANCEL_IDENTIFY_PROMPT } from "../../intents/intent-handlers/cancel.entry.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../state-handler.interface.js";

export class CancelIdentifyHandler implements StateHandler {
  readonly state = ConversationState.CANCEL_IDENTIFY;

  parseInput(input: string): ParseResult {
    const code = extractBookingCode(input);
    if (!code) {
      return { action: TransitionAction.STAY };
    }

    return {
      action: TransitionAction.ADVANCE,
      patch: {
        bookingCode: code,
        metadata: { cancelCode: code },
      },
    };
  }

  buildPrompt() {
    return { text: CANCEL_IDENTIFY_PROMPT };
  }
}
