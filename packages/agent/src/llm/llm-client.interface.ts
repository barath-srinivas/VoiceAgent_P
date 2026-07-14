import type { ConsultationTopic, CallSession, Slot } from "@voice-agent/shared";

export type ResponseTemplate =
  | "topic_prompt"
  | "time_pref_prompt"
  | "offer_slots_prompt"
  | "confirm_prompt";

export interface TopicExtraction {
  topic: ConsultationTopic | null;
  confidence: number;
  needsClarification: boolean;
}

export interface TimePreferenceExtraction {
  date: string | null;
  window: string | null;
  confidence: number;
}

export interface SlotChoiceExtraction {
  choice: 1 | 2 | "neither" | null;
  confidence: number;
}

export interface BookingCodeExtraction {
  code: string | null;
}

export interface LlmClient {
  extractTopic(input: string, session: CallSession): Promise<TopicExtraction>;
  extractTimePreference(input: string): Promise<TimePreferenceExtraction>;
  extractSlotChoice(
    input: string,
    offeredSlots: Slot[],
  ): Promise<SlotChoiceExtraction>;
  extractBookingCode(input: string): Promise<BookingCodeExtraction>;
  phraseResponse(
    template: ResponseTemplate,
    context: Record<string, unknown>,
  ): Promise<string>;
}
