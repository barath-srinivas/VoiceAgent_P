import { mkdirSync, appendFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { TOPIC_LABELS } from "@voice-agent/shared";
import type { Slot } from "@voice-agent/shared";
import { BookingCodeGenerator } from "./booking-code.generator.js";
import {
  InMemoryBookingRepository,
  type BookingRepository,
} from "./booking.repository.js";
import { BookingOrchestrator } from "./orchestrator.js";
import { SecureLinkService } from "../secure-link/secure-link.service.js";
import type {
  AdvisorDraftInput,
  AppendPreBookingInput,
  CreateHoldInput,
  CreateWaitlistHoldInput,
  UpdatePreBookingInput,
} from "./types.js";

export class MockBookingCalendarPort {
  lastHold: CreateHoldInput | null = null;
  lastWaitlistHold: CreateWaitlistHoldInput | null = null;
  lastUpdatedHold: { eventId: string; newSlot: Slot } | null = null;
  releasedEventIds: string[] = [];

  async createTentativeHold(
    input: CreateHoldInput,
  ): Promise<{ eventId: string }> {
    this.lastHold = input;
    return { eventId: `mock_evt_${input.bookingCode}` };
  }

  async createWaitlistHold(
    input: CreateWaitlistHoldInput,
  ): Promise<{ eventId: string }> {
    this.lastWaitlistHold = input;
    return { eventId: `mock_waitlist_${input.bookingCode}` };
  }

  async updateHold(eventId: string, newSlot: Slot): Promise<void> {
    this.lastUpdatedHold = { eventId, newSlot };
  }

  async releaseHold(eventId: string): Promise<void> {
    this.releasedEventIds.push(eventId);
  }
}

export class FileBookingNotesPort {
  constructor(
    private logPath = resolve(process.cwd(), "data/advisor-pre-bookings.log"),
  ) {
    mkdirSync(resolve(this.logPath, ".."), { recursive: true });
  }

  async appendPreBooking(input: AppendPreBookingInput): Promise<void> {
    appendFileSync(this.logPath, `${formatLine(input)}\n`, "utf8");
  }

  async updatePreBooking(
    code: string,
    patch: UpdatePreBookingInput,
  ): Promise<void> {
    appendFileSync(
      this.logPath,
      `${JSON.stringify({
        code,
        patch,
        ts: new Date().toISOString(),
        action: "update_pre_booking",
      })}\n`,
      "utf8",
    );
  }
}

function formatLine(input: AppendPreBookingInput): string {
  return JSON.stringify({
    documentName: "Advisor Pre-Bookings",
    date: input.date,
    topic: TOPIC_LABELS[input.topic],
    slot: input.slot,
    code: input.code,
    status: input.status,
    ts: new Date().toISOString(),
  });
}

export class FileBookingEmailPort {
  constructor(
    private advisorEmail: string,
    private dir = resolve(process.cwd(), "data/email-drafts"),
  ) {
    mkdirSync(this.dir, { recursive: true });
  }

  async createAdvisorDraft(
    input: AdvisorDraftInput,
  ): Promise<{ draftId: string }> {
    const topicLabel = TOPIC_LABELS[input.topic];
    const subject = buildDraftSubject(input.type, input.bookingCode, topicLabel);
    const body = buildDraftBody(input.type, input.bookingCode, topicLabel, input.slot);
    const draftId = `draft_${crypto.randomUUID()}`;

    writeFileSync(
      join(this.dir, `${draftId}.json`),
      JSON.stringify(
        {
          draftId,
          to: this.advisorEmail,
          subject,
          body,
          bookingCode: input.bookingCode,
          draftType: input.type,
          status: "pending_approval",
          createdAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      "utf8",
    );

    return { draftId };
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

export type CreateMockBookingOrchestratorOptions = {
  bookingCodePrefix?: string;
  secureLinkBaseUrl?: string;
  linkSecret?: string;
  secureLinkTtlHours?: number;
  advisorEmail?: string;
  repo?: BookingRepository;
  calendar?: MockBookingCalendarPort;
  notes?: FileBookingNotesPort;
  email?: FileBookingEmailPort;
};

export function createMockBookingOrchestrator(
  options: CreateMockBookingOrchestratorOptions = {},
): BookingOrchestrator {
  const repo = options.repo ?? new InMemoryBookingRepository();
  const prefix = options.bookingCodePrefix ?? "NL";
  const codeGenerator = new BookingCodeGenerator(prefix, repo);
  const secureLink = new SecureLinkService(
    options.secureLinkBaseUrl ?? "https://portal.example.com/complete",
    options.linkSecret ?? "change-me-in-production",
    options.secureLinkTtlHours ?? 72,
  );

  return new BookingOrchestrator(
    codeGenerator,
    options.calendar ?? new MockBookingCalendarPort(),
    options.notes ?? new FileBookingNotesPort(),
    options.email ??
      new FileBookingEmailPort(
        options.advisorEmail ?? "advisor@example.com",
      ),
    secureLink,
    repo,
  );
}
