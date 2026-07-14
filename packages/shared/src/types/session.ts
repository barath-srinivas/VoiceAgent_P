import type { ConsultationTopic } from "../enums/consultation-topic.js";
import type { ConversationState } from "../enums/conversation-state.js";
import type { Intent } from "./intents.js";
import type { Slot } from "./calendar.js";

export interface TimePreference {
  date?: string;
  window?: "morning" | "afternoon" | "evening" | string;
  rawText?: string;
}

export interface CallSession {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  state: ConversationState;
  activeIntent: Intent | null;
  disclaimerAcknowledged: boolean;
  topic: ConsultationTopic | null;
  timePreference: TimePreference | null;
  offeredSlots: Slot[];
  selectedSlot: Slot | null;
  bookingCode: string | null;
  secureLinkUrl: string | null;
  calendarEventId: string | null;
  timezone: "Asia/Kolkata";
  turnCount: number;
  lastAgentPrompt: string | null;
  metadata: Record<string, unknown>;
}
