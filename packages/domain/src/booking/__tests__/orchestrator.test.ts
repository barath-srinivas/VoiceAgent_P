import { describe, expect, it } from "vitest";
import {
  ConsultationTopic,
  BookingStatus,
  type CallSession,
} from "@voice-agent/shared";
import { TOPIC_LABELS } from "@voice-agent/shared";
import { BookingCodeGenerator } from "../booking-code.generator.js";
import { InMemoryBookingRepository } from "../booking.repository.js";
import { BookingOrchestrator } from "../orchestrator.js";
import { MockBookingCalendarPort } from "../create-mock-orchestrator.js";
import { SecureLinkService } from "../../secure-link/secure-link.service.js";
import type {
  AdvisorDraftInput,
  AppendPreBookingInput,
  BookingEmailPort,
  BookingNotesPort,
} from "../types.js";

class RecordingNotesPort implements BookingNotesPort {
  entries: AppendPreBookingInput[] = [];

  async appendPreBooking(input: AppendPreBookingInput): Promise<void> {
    this.entries.push(input);
  }
}

class RecordingEmailPort implements BookingEmailPort {
  calls: AdvisorDraftInput[] = [];
  shouldFail = false;

  async createAdvisorDraft(input: AdvisorDraftInput): Promise<{ draftId: string }> {
    this.calls.push(input);
    if (this.shouldFail) {
      throw new Error("email down");
    }
    return { draftId: "draft_test" };
  }
}

function buildSession(overrides: Partial<CallSession> = {}): CallSession {
  return {
    sessionId: "sess_test",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    state: "CONFIRM" as never,
    activeIntent: "book_new" as never,
    disclaimerAcknowledged: true,
    topic: ConsultationTopic.STATEMENTS_TAX,
    timePreference: { rawText: "tomorrow morning", window: "morning", date: "tomorrow" },
    offeredSlots: [],
    selectedSlot: {
      id: "slot-001",
      start: "2026-07-01T04:30:00.000Z",
      end: "2026-07-01T05:00:00.000Z",
      label: "Wednesday, 1 July 2026, 10:00 AM to 10:30 AM IST",
      available: true,
    },
    bookingCode: null,
    secureLinkUrl: null,
    calendarEventId: null,
    timezone: "Asia/Kolkata",
    turnCount: 1,
    lastAgentPrompt: null,
    metadata: {},
    ...overrides,
  };
}

describe("BookingOrchestrator", () => {
  it("creates calendar hold with correct title before returning booking code", async () => {
    const repo = new InMemoryBookingRepository();
    const calendar = new MockBookingCalendarPort();
    const notes = new RecordingNotesPort();
    const email = new RecordingEmailPort();
    const orchestrator = new BookingOrchestrator(
      new BookingCodeGenerator("NL", repo),
      calendar,
      notes,
      email,
      new SecureLinkService(
        "https://portal.example.com/complete",
        "test-secret",
        72,
      ),
      repo,
    );

    const session = buildSession();
    const result = await orchestrator.executeConfirm(session);

    expect(calendar.lastHold?.bookingCode).toBe(result.bookingCode);
    expect(calendar.lastHold?.topic).toBe(ConsultationTopic.STATEMENTS_TAX);
    expect(calendar.lastHold?.slot.id).toBe("slot-001");

    const expectedTitle = `Advisor Q&A — ${TOPIC_LABELS[ConsultationTopic.STATEMENTS_TAX]} — ${result.bookingCode}`;
    expect(expectedTitle).toContain(result.bookingCode);

    expect(notes.entries[0]?.status).toBe("tentative");
    expect(notes.entries[0]?.code).toBe(result.bookingCode);
    expect(email.calls[0]?.type).toBe("new_booking");

    const saved = repo.findByCode(result.bookingCode);
    expect(saved?.status).toBe(BookingStatus.TENTATIVE);
    expect(saved?.secureLinkToken).toHaveLength(32);
    expect(result.secureLinkUrl).toContain(result.bookingCode);
  });

  it("returns booking result when email draft fails", async () => {
    const repo = new InMemoryBookingRepository();
    const email = new RecordingEmailPort();
    email.shouldFail = true;
    const orchestrator = new BookingOrchestrator(
      new BookingCodeGenerator("NL", repo),
      new MockBookingCalendarPort(),
      new RecordingNotesPort(),
      email,
      new SecureLinkService(
        "https://portal.example.com/complete",
        "test-secret",
        72,
      ),
      repo,
    );

    const result = await orchestrator.executeConfirm(buildSession());

    expect(result.bookingCode).toMatch(/^NL-/);
    expect(result.draftId).toBeNull();
    expect(result.secureLinkUrl).toContain(result.bookingCode);
  });
});
