import { describe, expect, it } from "vitest";
import { ConversationState } from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";
import { createMockBookingOrchestrator } from "@voice-agent/domain";

describe("e2e book-new waitlist", () => {
  it("branches to waitlist handoff when calendar is empty", async () => {
    const dm = createDialogueManager({
      useConfig: false,
      useMockLlm: true,
      emptyMode: true,
      orchestrator: createMockBookingOrchestrator(),
    });
    let { session } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "2");
    ({ session } = await dm.processTurn(session.sessionId, "tomorrow"));

    expect(session.state).toBe(ConversationState.HANDOFF_WAITLIST);
    expect(session.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(session.secureLinkUrl).toContain(session.bookingCode!);
  });
});
