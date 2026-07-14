import { describe, expect, it } from "vitest";
import {
  BookingStatus,
  ConversationState,
  Intent,
} from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";
import {
  createMockBookingOrchestrator,
  InMemoryBookingRepository,
  MockBookingCalendarPort,
} from "@voice-agent/domain";

async function completeBookNew(dm: ReturnType<typeof createDialogueManager>) {
  let { session } = await dm.startSession();
  await dm.processTurn(session.sessionId, "yes");
  await dm.processTurn(session.sessionId, "1");
  await dm.processTurn(session.sessionId, "tomorrow morning");
  await dm.processTurn(session.sessionId, "1");
  ({ session } = await dm.processTurn(session.sessionId, "yes"));
  return session;
}

describe("Phase 7 secondary intents", () => {
  it("reschedules an existing booking end-to-end", async () => {
    const repo = new InMemoryBookingRepository();
    const calendar = new MockBookingCalendarPort();
    const orchestrator = createMockBookingOrchestrator({ repo, calendar });
    const dm = createDialogueManager({
      useConfig: false,
      orchestrator,
    });

    const booked = await completeBookNew(dm);
    const code = booked.bookingCode!;

    const session = dm.createGreetSession();
    let turn = await dm.processTurn(session.sessionId, "reschedule my booking");
    expect(turn.response.text).toContain("booking code");

    turn = await dm.processTurn(session.sessionId, code);
    expect(turn.session.state).toBe(ConversationState.TIME_PREF);
    expect(turn.session.activeIntent).toBe(Intent.RESCHEDULE);

    await dm.processTurn(session.sessionId, "Friday afternoon");
    await dm.processTurn(session.sessionId, "1");
    turn = await dm.processTurn(session.sessionId, "yes");

    expect(turn.session.state).toBe(ConversationState.CLOSED);
    expect(turn.response.text).toContain("rescheduled");
    expect(repo.findByCode(code)?.status).toBe(BookingStatus.RESCHEDULED);
    expect(calendar.lastUpdatedHold?.eventId).toBe(booked.calendarEventId);
  });

  it("cancels an existing booking end-to-end", async () => {
    const repo = new InMemoryBookingRepository();
    const calendar = new MockBookingCalendarPort();
    const orchestrator = createMockBookingOrchestrator({ repo, calendar });
    const dm = createDialogueManager({
      useConfig: false,
      orchestrator,
    });

    const booked = await completeBookNew(dm);
    const code = booked.bookingCode!;

    const session = dm.createGreetSession();
    await dm.processTurn(session.sessionId, "cancel booking");
    await dm.processTurn(session.sessionId, code);
    const { session: closed, response } = await dm.processTurn(
      session.sessionId,
      "yes",
    );

    expect(closed.state).toBe(ConversationState.CLOSED);
    expect(response.text).toContain("cancelled");
    expect(repo.findByCode(code)?.status).toBe(BookingStatus.CANCELLED);
    expect(calendar.releasedEventIds).toContain(booked.calendarEventId);
  });

  it("keeps booking when cancel is declined", async () => {
    const repo = new InMemoryBookingRepository();
    const orchestrator = createMockBookingOrchestrator({ repo });
    const dm = createDialogueManager({ useConfig: false, orchestrator });

    const booked = await completeBookNew(dm);
    const code = booked.bookingCode!;

    const session = dm.createGreetSession();
    await dm.processTurn(session.sessionId, "cancel booking");
    await dm.processTurn(session.sessionId, code);
    const { response } = await dm.processTurn(session.sessionId, "no");

    expect(response.text).toContain("kept");
    expect(repo.findByCode(code)?.status).toBe(BookingStatus.TENTATIVE);
  });

  it("switches intent mid-flow from book-new to check availability", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "2");
    ({ session } = await dm.processTurn(
      session.sessionId,
      "when are you available",
    ));

    expect(session.activeIntent).toBe(Intent.CHECK_AVAILABILITY);
    expect(session.state).toBe(ConversationState.AVAIL_PRESENT);
  });

  it("rejects unknown booking code on reschedule", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const session = dm.createGreetSession();

    await dm.processTurn(session.sessionId, "reschedule my booking");
    const { session: routed, response } = await dm.processTurn(
      session.sessionId,
      "NL-ZZZZ",
    );

    expect(routed.state).toBe(ConversationState.RESCHEDULE_IDENTIFY);
    expect(response.text).toContain("couldn't find");
  });
});
