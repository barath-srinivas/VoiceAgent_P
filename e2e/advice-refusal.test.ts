import { describe, expect, it } from "vitest";
import { createE2eDialogueManager } from "./helpers.js";

describe("e2e advice refusal", () => {
  it("refuses investment advice", async () => {
    const dm = createE2eDialogueManager();
    const { session } = await dm.startSession();

    const { response } = await dm.processTurn(
      session.sessionId,
      "which fund should I invest in",
    );

    expect(response.text).toContain("cannot provide investment advice");
    expect(response.text).toContain("Educational resources:");
  });
});
