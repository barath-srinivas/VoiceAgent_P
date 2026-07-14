import { ConversationState, type CallSession } from "@voice-agent/shared";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import {
  isConfirmNo,
  isConfirmYes,
} from "../../../utils/normalize-user-input.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../../state-handler.interface.js";

export class ConfirmHandler implements StateHandler {
  readonly state = ConversationState.CONFIRM;

  parseInput(input: string): ParseResult {
    if (isConfirmYes(input)) {
      return { action: TransitionAction.ADVANCE };
    }

    if (isConfirmNo(input)) {
      return {
        action: TransitionAction.RETRY,
        patch: { selectedSlot: null },
      };
    }

    return { action: TransitionAction.STAY };
  }

  buildPrompt(session: CallSession) {
    return { text: RESPONSES.confirm(session) };
  }
}
