import { describe, expect, it } from "vitest";
import { ConversationState } from "@voice-agent/shared";
import { PII_REDIRECT_MESSAGE } from "@voice-agent/shared";
import { createE2eDialogueManager } from "./helpers.js";

describe("e2e pii blocked", () => {
  it("redirects phone numbers without storing PII", async () => {
    const dm = createE2eDialogueManager();
    const { session } = await dm.startSession();

    const turn = await dm.processTurn(session.sessionId, "9876543210");
    expect(turn.response.text).toBe(PII_REDIRECT_MESSAGE);
    expect(turn.session.state).toBe(ConversationState.DISCLAIMER);
    expect(turn.session.bookingCode).toBeNull();
  });
});
