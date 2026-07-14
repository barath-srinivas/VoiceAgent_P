import { describe, expect, it } from "vitest";
import {
  BookingStatus,
  ConsultationTopic,
  ConversationState,
  Intent,
} from "@voice-agent/shared";
import {
  createMockBookingOrchestrator,
  InMemoryBookingRepository,
  MockBookingCalendarPort,
  FileBookingNotesPort,
} from "@voice-agent/domain";
import { BookingOrchestrator } from "../orchestrator.js";
import { BookingCodeGenerator } from "../booking-code.generator.js";
import { SecureLinkService } from "../../secure-link/secure-link.service.js";
import { FileBookingEmailPort } from "../create-mock-orchestrator.js";

describe("BookingOrchestrator phase 7 operations", () => {
  function buildOrchestrator(repo = new InMemoryBookingRepository()) {
    const calendar = new MockBookingCalendarPort();
    const notes = new FileBookingNotesPort(
      `${process.cwd()}/data/test-pre-bookings-${crypto.randomUUID()}.log`,
    );
    const email = new FileBookingEmailPort("advisor@example.com");

    return {
      orchestrator: new BookingOrchestrator(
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
      ),
      calendar,
      repo,
    };
  }

  function seedBooking(repo: InMemoryBookingRepository, code = "NL-TEST") {
    repo.save({
      bookingCode: code,
      sessionId: "sess_seed",
      topic: ConsultationTopic.KYC_ONBOARDING,
      slot: {
        id: "slot-001",
        start: "2026-07-01T04:30:00.000Z",
        end: "2026-07-01T05:00:00.000Z",
        label: "Wednesday, 1 July 2026, 10:00 AM to 10:30 AM IST",
        available: true,
      },
      timePreference: { rawText: "tomorrow morning" },
      status: BookingStatus.TENTATIVE,
      calendarEventId: "mock_evt_seed",
      secureLinkToken: "token",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  }

  it("reschedules a booking and updates repository status", async () => {
    const repo = new InMemoryBookingRepository();
    seedBooking(repo, "NL-RSC1");
    const { orchestrator, calendar } = buildOrchestrator(repo);

    const newSlot = {
      id: "slot-004",
      start: "2026-07-03T08:30:00.000Z",
      end: "2026-07-03T09:00:00.000Z",
      label: "Friday, 3 July 2026, 2:00 PM to 2:30 PM IST",
      available: true,
    };

    await orchestrator.reschedule("NL-RSC1", newSlot);

    expect(calendar.lastUpdatedHold?.eventId).toBe("mock_evt_seed");
    expect(calendar.lastUpdatedHold?.newSlot.id).toBe("slot-004");

    const updated = repo.findByCode("NL-RSC1");
    expect(updated?.status).toBe(BookingStatus.RESCHEDULED);
    expect(updated?.slot?.label).toContain("Friday");
  });

  it("cancels a booking and releases the calendar hold", async () => {
    const repo = new InMemoryBookingRepository();
    seedBooking(repo, "NL-CAN1");
    const { orchestrator, calendar } = buildOrchestrator(repo);

    await orchestrator.cancel("NL-CAN1");

    expect(calendar.releasedEventIds).toContain("mock_evt_seed");
    expect(repo.findByCode("NL-CAN1")?.status).toBe(BookingStatus.CANCELLED);
  });

  it("executes waitlist pipeline", async () => {
    const orchestrator = createMockBookingOrchestrator();
    const session = {
      sessionId: "sess_wait",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      state: ConversationState.WAITLIST,
      activeIntent: Intent.BOOK_NEW,
      disclaimerAcknowledged: true,
      topic: ConsultationTopic.STATEMENTS_TAX,
      timePreference: { rawText: "next week afternoon", window: "afternoon" },
      offeredSlots: [],
      selectedSlot: null,
      bookingCode: null,
      secureLinkUrl: null,
      calendarEventId: null,
      timezone: "Asia/Kolkata" as const,
      turnCount: 1,
      lastAgentPrompt: null,
      metadata: {},
    };

    const result = await orchestrator.executeWaitlist(session);

    expect(result.bookingCode).toMatch(/^NL-/);
    expect(result.secureLinkUrl).toContain(result.bookingCode);
    expect(orchestrator.findBooking(result.bookingCode)?.status).toBe(
      BookingStatus.WAITLIST,
    );
  });
});
