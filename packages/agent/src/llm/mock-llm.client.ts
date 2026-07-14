import type { Slot } from "@voice-agent/shared";
import { matchTopic } from "../states/book-new/handlers/topic.handler.js";
import { parseTimePreference } from "../states/book-new/handlers/time-pref.handler.js";
import type {
  BookingCodeExtraction,
  LlmClient,
  ResponseTemplate,
  SlotChoiceExtraction,
  TimePreferenceExtraction,
  TopicExtraction,
} from "./llm-client.interface.js";
import type { CallSession } from "@voice-agent/shared";

const BOOKING_CODE_PATTERN = /\b([A-Z]{2}-[A-HJ-NP-Z2-9]{4})\b/;

const SLOT_ONE =
  /^(?:option\s*)?1$|^first$|\b(?:the\s+)?first\s+(?:one|option|slot)\b/;
const SLOT_TWO =
  /^(?:option\s*)?2$|^second$|\b(?:the\s+)?second\s+(?:one|option|slot)\b/;
const NEITHER =
  /\b(neither|none|no|not these|different|other|doesn't work|does not work)\b/;

const SLOT_LABEL_STOP_WORDS = new Set([
  "option",
  "the",
  "one",
  "slot",
  "morning",
  "afternoon",
  "evening",
  "please",
  "take",
  "want",
  "like",
]);

function matchSlotByLabel(input: string, slots: Slot[]): 1 | 2 | null {
  const normalized = input.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  const tokens = normalized
    .split(/[^a-z0-9]+/)
    .filter(
      (token) => token.length > 2 && !SLOT_LABEL_STOP_WORDS.has(token),
    );

  for (let index = 0; index < Math.min(slots.length, 2); index++) {
    const label = slots[index]!.label.toLowerCase();
    if (tokens.some((token) => label.includes(token))) {
      return (index + 1) as 1 | 2;
    }
  }

  return null;
}

export function extractSlotChoiceFromText(
  input: string,
  offeredSlots: Slot[],
): SlotChoiceExtraction {
  const normalized = input.trim().toLowerCase();

  if (NEITHER.test(normalized)) {
    return { choice: "neither", confidence: 0.9 };
  }

  if (SLOT_ONE.test(normalized) && offeredSlots[0]) {
    return { choice: 1, confidence: 0.9 };
  }

  if (SLOT_TWO.test(normalized) && offeredSlots[1]) {
    return { choice: 2, confidence: 0.9 };
  }

  const labelMatch = matchSlotByLabel(input, offeredSlots);
  if (labelMatch === 1 && offeredSlots[0]) {
    return { choice: 1, confidence: 0.8 };
  }
  if (labelMatch === 2 && offeredSlots[1]) {
    return { choice: 2, confidence: 0.8 };
  }

  return { choice: null, confidence: 0 };
}

export function extractTopicFromText(
  input: string,
  _session: CallSession,
): TopicExtraction {
  const topic = matchTopic(input);
  if (!topic) {
    const normalized = input.trim().toLowerCase();
    if (!normalized) {
      return { topic: null, confidence: 0, needsClarification: true };
    }

    return { topic: null, confidence: 0.2, needsClarification: true };
  }

  return { topic, confidence: 0.9, needsClarification: false };
}

export function extractTimePreferenceFromText(
  input: string,
): TimePreferenceExtraction {
  const parsed = parseTimePreference(input);
  if (!parsed) {
    return { date: null, window: null, confidence: 0 };
  }

  if (!parsed.date && !parsed.window) {
    return { date: null, window: null, confidence: 0.3 };
  }

  return {
    date: parsed.date ?? null,
    window: parsed.window ?? null,
    confidence: 0.85,
  };
}

export function extractBookingCodeFromText(input: string): BookingCodeExtraction {
  const match = input.toUpperCase().match(BOOKING_CODE_PATTERN);
  return { code: match?.[1] ?? null };
}

export function phraseResponseFromTemplate(
  _template: ResponseTemplate,
  context: Record<string, unknown>,
): string {
  const template = context.template;
  if (typeof template === "string" && template.trim()) {
    return template;
  }

  const text = context.text;
  if (typeof text === "string" && text.trim()) {
    return text;
  }

  return "";
}

/** CI-safe client — no API key; delegates to keyword/heuristic parsers. */
export class MockLlmClient implements LlmClient {
  async extractTopic(input: string, session: CallSession): Promise<TopicExtraction> {
    return extractTopicFromText(input, session);
  }

  async extractTimePreference(input: string): Promise<TimePreferenceExtraction> {
    return extractTimePreferenceFromText(input);
  }

  async extractSlotChoice(
    input: string,
    offeredSlots: Slot[],
  ): Promise<SlotChoiceExtraction> {
    return extractSlotChoiceFromText(input, offeredSlots);
  }

  async extractBookingCode(input: string): Promise<BookingCodeExtraction> {
    return extractBookingCodeFromText(input);
  }

  async phraseResponse(
    template: ResponseTemplate,
    context: Record<string, unknown>,
  ): Promise<string> {
    return phraseResponseFromTemplate(template, context);
  }
}
