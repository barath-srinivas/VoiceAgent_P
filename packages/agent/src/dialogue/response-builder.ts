import { ConversationState, type CallSession } from "@voice-agent/shared";
import { RESPONSES } from "../prompts/scripted-responses.js";
import { buildDisclaimerReprompt } from "../states/book-new/handlers/disclaimer.handler.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../states/state-handler.interface.js";
import type { AgentResponse } from "../types.js";

export class ResponseBuilder {
  async build(
    handler: StateHandler,
    session: CallSession,
    parseResult: ParseResult,
    state: ConversationState,
  ): Promise<AgentResponse> {
    if (parseResult.action === TransitionAction.STAY) {
      switch (state) {
        case ConversationState.DISCLAIMER:
          return buildDisclaimerReprompt();
        case ConversationState.TOPIC:
          return { text: RESPONSES.topicInvalid() };
        case ConversationState.TIME_PREF:
          return { text: RESPONSES.timePrefInvalid() };
        case ConversationState.OFFER_SLOTS:
          return { text: RESPONSES.offerSlotsInvalid() };
        case ConversationState.CONFIRM:
          return { text: RESPONSES.confirmReprompt() };
        default:
          break;
      }
    }

    return handler.buildPrompt(session);
  }
}
