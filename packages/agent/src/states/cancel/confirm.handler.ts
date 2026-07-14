import { ConversationState, type CallSession } from "@voice-agent/shared";
import {
  TransitionAction,
  type StateHandler,
} from "../state-handler.interface.js";

export class CancelConfirmHandler implements StateHandler {
  readonly state = ConversationState.CANCEL_CONFIRM;

  parseInput(input: string) {
    const normalized = input.trim().toLowerCase();
    if (/^(yes|confirm|cancel it|proceed)$/.test(normalized)) {
      return { action: TransitionAction.ADVANCE };
    }

    if (/^(no|keep|don't cancel|do not cancel)$/.test(normalized)) {
      return { action: TransitionAction.RETRY };
    }

    return { action: TransitionAction.STAY };
  }

  buildPrompt(session: CallSession) {
    return {
      text: `Please confirm you want to cancel tentative booking ${session.bookingCode}. Reply yes to cancel or no to keep it.`,
    };
  }
}
