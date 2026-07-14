import {
  ConversationState,
  TOPIC_LABELS,
  type CallSession,
} from "@voice-agent/shared";
import { PreparationContentService } from "@voice-agent/domain";
import {
  TransitionAction,
  type StateHandler,
} from "../state-handler.interface.js";

const prepContent = new PreparationContentService();

export class PrepRespondHandler implements StateHandler {
  readonly state = ConversationState.PREP_RESPOND;

  parseInput() {
    return { action: TransitionAction.STAY };
  }

  buildPrompt(session: CallSession) {
    const topic = session.topic!;
    return {
      text: prepContent.formatResponse(topic, TOPIC_LABELS[topic]),
    };
  }
}
