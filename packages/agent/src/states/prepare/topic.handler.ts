import { ConversationState } from "@voice-agent/shared";

import { PREP_TOPIC_PROMPT } from "../../intents/intent-handlers/prepare.entry.js";

import type { LlmClient } from "../../llm/llm-client.interface.js";

import {

  TransitionAction,

  type ParseResult,

  type StateHandler,

} from "../state-handler.interface.js";

import type { CallSession } from "@voice-agent/shared";



const CONFIDENCE_THRESHOLD = 0.6;



export class PrepTopicHandler implements StateHandler {

  readonly state = ConversationState.PREP_TOPIC;



  constructor(private llm: LlmClient) {}



  async parseInput(input: string, session: CallSession): Promise<ParseResult> {

    const extraction = await this.llm.extractTopic(input, session);



    if (extraction.needsClarification || !extraction.topic) {

      return { action: TransitionAction.STAY };

    }



    if (extraction.confidence < CONFIDENCE_THRESHOLD) {

      return { action: TransitionAction.STAY };

    }



    return {

      action: TransitionAction.ADVANCE,

      patch: { topic: extraction.topic },

    };

  }



  buildPrompt() {

    return { text: PREP_TOPIC_PROMPT };

  }

}

