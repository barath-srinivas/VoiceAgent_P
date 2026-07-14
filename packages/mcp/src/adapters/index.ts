import type { ConsultationTopic, Slot, TimePreference } from "@voice-agent/shared";
import { TOPIC_LABELS } from "@voice-agent/shared";
import type { McpHub } from "../client/mcp-hub.js";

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

export type CreateDraftInput = {
  to: string;
  subject: string;
  body: string;
  bookingCode: string;
  draftType: "new_booking" | "reschedule" | "cancel" | "waitlist";
};

export interface CalendarAdapter {
  createTentativeHold(input: CreateHoldInput): Promise<{ eventId: string }>;
  createWaitlistHold(input: CreateWaitlistHoldInput): Promise<{ eventId: string }>;
  updateHold(eventId: string, newSlot: Slot): Promise<void>;
  releaseHold(eventId: string): Promise<void>;
}

export interface NotesAdapter {
  appendPreBooking(input: AppendPreBookingInput): Promise<void>;
  updatePreBooking(code: string, patch: UpdatePreBookingInput): Promise<void>;
}

export interface EmailAdapter {
  createDraft(input: CreateDraftInput): Promise<{ draftId: string }>;
  createAdvisorDraft(input: AdvisorDraftInput): Promise<{ draftId: string }>;
}

export class CalendarMcpAdapter implements CalendarAdapter {
  constructor(private hub: McpHub) {}

  async createTentativeHold(
    input: CreateHoldInput,
  ): Promise<{ eventId: string }> {
    const title = `Advisor Q&A — ${TOPIC_LABELS[input.topic]} — ${input.bookingCode}`;
    return this.hub.callTool("calendar", "create_hold", {
      title,
      slotId: input.slot.id,
      start: input.slot.start,
      end: input.slot.end,
      bookingCode: input.bookingCode,
      status: "tentative",
    });
  }

  async createWaitlistHold(
    input: CreateWaitlistHoldInput,
  ): Promise<{ eventId: string }> {
    const title = `Advisor Waitlist — ${TOPIC_LABELS[input.topic]} — ${input.bookingCode}`;
    return this.hub.callTool("calendar", "create_hold", {
      title,
      slotId: "waitlist",
      bookingCode: input.bookingCode,
      status: "waitlist",
    });
  }

  async updateHold(eventId: string, newSlot: Slot): Promise<void> {
    await this.hub.callTool("calendar", "update_hold", {
      eventId,
      newSlotId: newSlot.id,
      start: newSlot.start,
      end: newSlot.end,
    });
  }

  async releaseHold(eventId: string): Promise<void> {
    await this.hub.callTool("calendar", "release_hold", { eventId });
  }
}

export class NotesMcpAdapter implements NotesAdapter {
  constructor(private hub: McpHub) {}

  async appendPreBooking(input: AppendPreBookingInput): Promise<void> {
    await this.hub.callTool("notes", "append_pre_booking", {
      documentName: "Advisor Pre-Bookings",
      date: input.date,
      topic: TOPIC_LABELS[input.topic],
      slot: input.slot,
      code: input.code,
      status: input.status,
    });
  }

  async updatePreBooking(
    code: string,
    patch: UpdatePreBookingInput,
  ): Promise<void> {
    await this.hub.callTool("notes", "update_pre_booking", { code, patch });
  }
}

export class EmailMcpAdapter implements EmailAdapter {
  constructor(
    private hub: McpHub,
    private advisorEmail: string,
  ) {}

  async createDraft(input: CreateDraftInput): Promise<{ draftId: string }> {
    return this.hub.callTool("email", "create_draft", input);
  }

  async createAdvisorDraft(
    input: AdvisorDraftInput,
  ): Promise<{ draftId: string }> {
    const topicLabel = TOPIC_LABELS[input.topic];
    const subject = buildDraftSubject(input.type, input.bookingCode, topicLabel);
    const body = buildDraftBody(
      input.type,
      input.bookingCode,
      topicLabel,
      input.slot,
    );

    return this.createDraft({
      to: this.advisorEmail,
      subject,
      body,
      bookingCode: input.bookingCode,
      draftType: input.type,
    });
  }
}

function buildDraftSubject(
  type: AdvisorDraftInput["type"],
  code: string,
  topicLabel: string,
): string {
  switch (type) {
    case "new_booking":
      return `New Pre-Booking: ${code} — ${topicLabel}`;
    case "reschedule":
      return `Reschedule Request: ${code} — ${topicLabel}`;
    case "cancel":
      return `Cancellation Request: ${code}`;
    case "waitlist":
      return `Waitlist Entry: ${code} — ${topicLabel}`;
  }
}

function buildDraftBody(
  type: AdvisorDraftInput["type"],
  code: string,
  topicLabel: string,
  slot: string,
): string {
  switch (type) {
    case "new_booking":
      return `A new tentative pre-booking was created.\n\nCode: ${code}\nTopic: ${topicLabel}\nSlot: ${slot}\nStatus: pending advisor approval.`;
    case "reschedule":
      return `A reschedule was requested.\n\nCode: ${code}\nTopic: ${topicLabel}\nNew slot: ${slot}`;
    case "cancel":
      return `A cancellation was requested.\n\nCode: ${code}`;
    case "waitlist":
      return `A waitlist entry was created.\n\nCode: ${code}\nTopic: ${topicLabel}\nPreference: ${slot}`;
  }
}

export function createMcpAdapters(
  hub: McpHub,
  advisorEmail: string,
): {
  calendar: CalendarMcpAdapter;
  notes: NotesMcpAdapter;
  email: EmailMcpAdapter;
} {
  return {
    calendar: new CalendarMcpAdapter(hub),
    notes: new NotesMcpAdapter(hub),
    email: new EmailMcpAdapter(hub, advisorEmail),
  };
}
