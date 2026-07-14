import { ConversationState, type CallSession } from "@voice-agent/shared";
import { IstFormatter } from "@voice-agent/domain";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import {
  TransitionAction,
  type StateHandler,
} from "../../state-handler.interface.js";

const istFormatter = new IstFormatter();

export class HandoffWaitlistHandler implements StateHandler {
  readonly state = ConversationState.HANDOFF_WAITLIST;

  parseInput() {
    return { action: TransitionAction.STAY };
  }

  buildPrompt(session: CallSession) {
    const spokenCode = session.bookingCode
      ? istFormatter.formatForSpeech(session.bookingCode)
      : "";
    return { text: RESPONSES.waitlistHandoff(session, spokenCode) };
  }
}
