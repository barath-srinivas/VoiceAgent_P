import { ConsultationTopic, ConversationState } from "@voice-agent/shared";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import type { LlmClient } from "../../../llm/llm-client.interface.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../../state-handler.interface.js";
import type { CallSession } from "@voice-agent/shared";

const CONFIDENCE_THRESHOLD = 0.6;

const TOPIC_MATCHERS: Array<{
  topic: ConsultationTopic;
  patterns: RegExp[];
}> = [
  {
    topic: ConsultationTopic.KYC_ONBOARDING,
    patterns: [/^1$/, /\bkyc\b/, /\bonboarding\b/],
  },
  {
    topic: ConsultationTopic.SIP_MANDATES,
    patterns: [/^2$/, /\bsip\b/, /\bmandates?\b/],
  },
  {
    topic: ConsultationTopic.STATEMENTS_TAX,
    patterns: [/^3$/, /\bstatements?\b/, /\btax\b/],
  },
  {
    topic: ConsultationTopic.WITHDRAWALS_TIMELINES,
    patterns: [/^4$/, /\bwithdrawals?\b/, /\btimelines?\b/],
  },
  {
    topic: ConsultationTopic.ACCOUNT_CHANGES_NOMINEE,
    patterns: [/^5$/, /\baccount\b/, /\bnominee\b/, /\bchanges?\b/],
  },
];

export function matchTopic(input: string): ConsultationTopic | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  for (const matcher of TOPIC_MATCHERS) {
    if (matcher.patterns.some((pattern) => pattern.test(normalized))) {
      return matcher.topic;
    }
  }

  return null;
}

export class TopicHandler implements StateHandler {
  readonly state = ConversationState.TOPIC;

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

  async buildPrompt(): Promise<{ text: string }> {
    const template = RESPONSES.topicList();
    const text = await this.llm.phraseResponse("topic_prompt", { template });
    return { text };
  }
}
