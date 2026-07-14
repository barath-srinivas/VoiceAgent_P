import { ConversationState } from "@voice-agent/shared";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import { isDisclaimerAcknowledgment } from "../../../utils/normalize-user-input.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../../state-handler.interface.js";

export class DisclaimerHandler implements StateHandler {
  readonly state = ConversationState.DISCLAIMER;

  parseInput(input: string): ParseResult {
    if (isDisclaimerAcknowledgment(input)) {
      return {
        action: TransitionAction.ADVANCE,
        patch: { disclaimerAcknowledged: true },
      };
    }

    return { action: TransitionAction.STAY };
  }

  buildPrompt() {
    return { text: RESPONSES.disclaimer() };
  }
}

export function buildDisclaimerReprompt() {
  return { text: RESPONSES.disclaimerReprompt() };
}
