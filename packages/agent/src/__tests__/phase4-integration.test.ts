import { describe, expect, it } from "vitest";
import {
  ConsultationTopic,
  ConversationState,
} from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";

describe("Phase 4 LLM integration", () => {
  it("extracts topic from free-form speech via mock LLM", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    ({ session } = await dm.processTurn(
      session.sessionId,
      "I need help with tax statements",
    ));

    expect(session.state).toBe(ConversationState.TIME_PREF);
    expect(session.topic).toBe(ConsultationTopic.STATEMENTS_TAX);
  });

  it("understands slot choice from natural phrasing", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "1");
    await dm.processTurn(session.sessionId, "Friday afternoon");
    ({ session } = await dm.processTurn(session.sessionId, "the first one"));

    expect(session.state).toBe(ConversationState.CONFIRM);
    expect(session.selectedSlot?.label).toContain("Friday");
  });

  it("disclaimer gate still blocks topic before acknowledgement", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    ({ session } = await dm.processTurn(
      session.sessionId,
      "I need help with tax statements",
    ));

    expect(session.state).toBe(ConversationState.DISCLAIMER);
    expect(session.topic).toBeNull();
  });

  it("blocks investment advice through compliance guard", async () => {
    const dm = createDialogueManager({ useConfig: false });
    const { session } = await dm.startSession();

    const { response } = await dm.processTurn(
      session.sessionId,
      "which fund should I invest in",
    );

    expect(response.text).toContain("cannot provide investment advice");
  });
});
