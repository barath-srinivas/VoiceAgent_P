import { describe, expect, it } from "vitest";
import { ConversationState, Intent } from "@voice-agent/shared";
import { createE2eDialogueManager } from "./helpers.js";

describe("e2e check availability", () => {
  it("returns IST availability windows", async () => {
    const dm = createE2eDialogueManager();
    const session = dm.createGreetSession();

    const { session: routed, response } = await dm.processTurn(
      session.sessionId,
      "when are you available",
    );

    expect(routed.activeIntent).toBe(Intent.CHECK_AVAILABILITY);
    expect(routed.state).toBe(ConversationState.AVAIL_PRESENT);
    expect(response.text).toContain("Advisor availability windows in IST");
    expect(response.text).toContain("Mondays");
  });
});
