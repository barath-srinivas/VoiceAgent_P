import { describe, expect, it } from "vitest";
import { BookingStatus, ConversationState } from "@voice-agent/shared";
import {
  createMockBookingOrchestrator,
  InMemoryBookingRepository,
} from "@voice-agent/domain";
import { createDialogueManager } from "@voice-agent/agent";

describe("e2e reschedule", () => {
  it("reschedules a confirmed booking", async () => {
    const repo = new InMemoryBookingRepository();
    const orchestrator = createMockBookingOrchestrator({ repo });
    const dm = createDialogueManager({
      useConfig: false,
      useMockLlm: true,
      orchestrator,
    });

    let { session } = await dm.startSession();
    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "1");
    await dm.processTurn(session.sessionId, "tomorrow morning");
    await dm.processTurn(session.sessionId, "1");
    ({ session } = await dm.processTurn(session.sessionId, "yes"));
    const code = session.bookingCode!;

    const rescheduleSession = dm.createGreetSession();
    await dm.processTurn(rescheduleSession.sessionId, "reschedule my booking");
    await dm.processTurn(rescheduleSession.sessionId, code);
    await dm.processTurn(rescheduleSession.sessionId, "Friday afternoon");
    await dm.processTurn(rescheduleSession.sessionId, "1");
    ({ session } = await dm.processTurn(rescheduleSession.sessionId, "yes"));

    expect(session.state).toBe(ConversationState.CLOSED);
    expect(repo.findByCode(code)?.status).toBe(BookingStatus.RESCHEDULED);
  });
});
