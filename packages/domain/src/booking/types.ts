import type {
  CallSession,
  ConsultationTopic,
  Slot,
  TimePreference,
} from "@voice-agent/shared";

export type BookingResult = {
  bookingCode: string;
  secureLinkUrl: string;
  eventId: string;
  draftId: string | null;
};

export type WaitlistResult = {
  bookingCode: string;
  secureLinkUrl: string;
  eventId: string;
  draftId: string | null;
};

export type CreateHoldInput = {
  topic: ConsultationTopic;
  slot: Slot;
  bookingCode: string;
};

export type CreateWaitlistHoldInput = {
  topic: ConsultationTopic;
  preference: TimePreference;
  bookingCode: string;
};

export type AppendPreBookingInput = {
  date: string;
  topic: ConsultationTopic;
  slot: string;
  code: string;
  status: "tentative" | "waitlist" | "cancelled" | "rescheduled";
};

export type UpdatePreBookingInput = {
  slot?: string;
  status?: "tentative" | "waitlist" | "cancelled" | "rescheduled";
};

export type AdvisorDraftInput = {
  bookingCode: string;
  topic: ConsultationTopic;
  slot: string;
  type: "new_booking" | "reschedule" | "cancel" | "waitlist";
};

export interface BookingCalendarPort {
  createTentativeHold(input: CreateHoldInput): Promise<{ eventId: string }>;
  createWaitlistHold(
    input: CreateWaitlistHoldInput,
  ): Promise<{ eventId: string }>;
  updateHold(eventId: string, newSlot: Slot): Promise<void>;
  releaseHold(eventId: string): Promise<void>;
}

export interface BookingNotesPort {
  appendPreBooking(input: AppendPreBookingInput): Promise<void>;
  updatePreBooking(code: string, patch: UpdatePreBookingInput): Promise<void>;
}

export interface BookingEmailPort {
  createAdvisorDraft(input: AdvisorDraftInput): Promise<{ draftId: string }>;
}

export type OrchestratorLogger = {
  warn(message: string, meta?: Record<string, unknown>): void;
};

export type { CallSession };
