import { ConversationState } from "@voice-agent/shared";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import {
  TransitionAction,
  type StateHandler,
} from "../../state-handler.interface.js";

export class GreetHandler implements StateHandler {
  readonly state = ConversationState.GREET;

  parseInput() {
    return { action: TransitionAction.ADVANCE };
  }

  buildPrompt() {
    return { text: RESPONSES.greet() };
  }
}
