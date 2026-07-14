import { ConversationState, type TimePreference } from "@voice-agent/shared";
import { RESPONSES } from "../../../prompts/scripted-responses.js";
import type { LlmClient } from "../../../llm/llm-client.interface.js";
import {
  TransitionAction,
  type ParseResult,
  type StateHandler,
} from "../../state-handler.interface.js";

const CONFIDENCE_THRESHOLD = 0.6;

export function parseTimePreference(input: string): TimePreference | null {
  const rawText = input.trim();
  if (!rawText) {
    return null;
  }

  const lower = rawText.toLowerCase();
  let window: TimePreference["window"];

  if (/\bmorning\b/.test(lower)) {
    window = "morning";
  } else if (/\bafternoon\b/.test(lower)) {
    window = "afternoon";
  } else if (/\bevening\b/.test(lower)) {
    window = "evening";
  }

  const dateMatch = lower.match(
    /\b(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d{4}-\d{2}-\d{2})\b/,
  );

  return {
    rawText,
    window,
    date: dateMatch?.[1],
  };
}

export class TimePrefHandler implements StateHandler {
  readonly state = ConversationState.TIME_PREF;

  constructor(private llm: LlmClient) {}

  async parseInput(input: string): Promise<ParseResult> {
    const extraction = await this.llm.extractTimePreference(input);

    if (extraction.confidence < CONFIDENCE_THRESHOLD) {
      return { action: TransitionAction.STAY };
    }

    if (!extraction.date && !extraction.window) {
      return { action: TransitionAction.STAY };
    }

    return {
      action: TransitionAction.ADVANCE,
      patch: {
        timePreference: {
          rawText: input.trim(),
          date: extraction.date ?? undefined,
          window: extraction.window ?? undefined,
        },
      },
    };
  }

  async buildPrompt(): Promise<{ text: string }> {
    const template = RESPONSES.timePref();
    const text = await this.llm.phraseResponse("time_pref_prompt", { template });
    return { text };
  }
}
