import { ConversationState, type CallSession } from "@voice-agent/shared";
import { IstFormatter } from "@voice-agent/domain";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import {
  TransitionAction,
  type StateHandler,
} from "../../state-handler.interface.js";

const istFormatter = new IstFormatter();

export class HandoffHandler implements StateHandler {
  readonly state = ConversationState.HANDOFF;

  parseInput() {
    return { action: TransitionAction.STAY };
  }

  buildPrompt(session: CallSession) {
    const spokenCode = session.bookingCode
      ? istFormatter.formatForSpeech(session.bookingCode)
      : "";
    return { text: RESPONSES.handoff(session, spokenCode) };
  }
}
