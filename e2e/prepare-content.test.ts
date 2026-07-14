import { describe, expect, it } from "vitest";
import { createE2eDialogueManager } from "./helpers.js";

describe("e2e prepare content", () => {
  it("returns topic-specific preparation guidance", async () => {
    const dm = createE2eDialogueManager();
    const session = dm.createGreetSession();

    await dm.processTurn(session.sessionId, "what should I bring");
    const { response } = await dm.processTurn(session.sessionId, "1");

    expect(response.text).toContain("Government-issued photo ID");
    expect(response.text).toContain("Educational resources:");
    expect(response.text).not.toMatch(/\d{10}/);
  });
});
