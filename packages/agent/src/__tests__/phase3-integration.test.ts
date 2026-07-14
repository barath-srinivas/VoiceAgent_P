import { describe, expect, it } from "vitest";
import { ConversationState, Intent } from "@voice-agent/shared";
import { PII_REDIRECT_MESSAGE } from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";

describe("Phase 3 dialogue integration", () => {
  it("blocks phone and email with redirect message", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const { session } = await dm.startSession();

    const phoneTurn = await dm.processTurn(session.sessionId, "9876543210");
    expect(phoneTurn.response.text).toBe(PII_REDIRECT_MESSAGE);
    expect(phoneTurn.session.state).toBe(ConversationState.DISCLAIMER);

    const emailTurn = await dm.processTurn(
      session.sessionId,
      "user@example.com",
    );
    expect(emailTurn.response.text).toBe(PII_REDIRECT_MESSAGE);
  });

  it("refuses investment advice and offers educational links", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const { session } = await dm.startSession();

    const { response } = await dm.processTurn(
      session.sessionId,
      "which fund should I invest in",
    );

    expect(response.text).toContain("cannot provide investment advice");
    expect(response.text).toContain("Educational resources:");
    expect(response.text).toContain("investing-basics");
  });

  it.each([
    ["book an appointment", ConversationState.DISCLAIMER, Intent.BOOK_NEW],
    ["reschedule my booking", ConversationState.RESCHEDULE_IDENTIFY, Intent.RESCHEDULE],
    ["cancel booking", ConversationState.CANCEL_IDENTIFY, Intent.CANCEL],
    ["what should I bring", ConversationState.PREP_TOPIC, Intent.WHAT_TO_PREPARE],
    ["check availability hours", ConversationState.AVAIL_PRESENT, Intent.CHECK_AVAILABILITY],
  ])(
    "routes '%s' from GREET to the correct intent flow",
    async (input, expectedState, expectedIntent) => {
      const dm = createDialogueManager({ useConfig: false });
      const session = dm.createGreetSession();

      const { session: routed, response } = await dm.processTurn(
        session.sessionId,
        input,
      );

      expect(routed.activeIntent).toBe(expectedIntent);
      expect(routed.state).toBe(expectedState);
      expect(response.text.length).toBeGreaterThan(0);
    },
  );

  it("prevents topic selection without disclaimer acknowledgement", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    ({ session } = await dm.processTurn(session.sessionId, "1"));
    expect(session.state).toBe(ConversationState.DISCLAIMER);
    expect(session.topic).toBeNull();
  });

  it("presents IST availability windows for check-availability intent", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const session = dm.createGreetSession();

    const { response } = await dm.processTurn(
      session.sessionId,
      "when are you available",
    );

    expect(response.text).toContain("Advisor availability windows in IST");
    expect(response.text).toContain("Mondays");
  });

  it("returns preparation guidance without PII", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const session = dm.createGreetSession();

    await dm.processTurn(session.sessionId, "what documents should I bring");
    const { response } = await dm.processTurn(session.sessionId, "1");

    expect(response.text).toContain("Government-issued photo ID");
    expect(response.text).toContain("educational guidance");
    expect(response.text).toContain("Educational resources:");
  });

  it("switches from disclaimer to reschedule on explicit intent", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const { session } = await dm.startSession();

    const { session: routed, response } = await dm.processTurn(
      session.sessionId,
      "reschedule my booking",
    );

    expect(routed.activeIntent).toBe(Intent.RESCHEDULE);
    expect(routed.state).toBe(ConversationState.RESCHEDULE_IDENTIFY);
    expect(response.text).toContain("booking code");
  });
});
