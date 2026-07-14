import { describe, expect, it } from "vitest";
import {
  isConfirmYes,
  isDisclaimerAcknowledgment,
  normalizeForMatching,
} from "../normalize-user-input.js";

describe("normalize-user-input", () => {
  it("strips trailing punctuation from voice transcripts", () => {
    expect(normalizeForMatching("Yes.")).toBe("yes");
    expect(normalizeForMatching("Yes?")).toBe("yes");
    expect(normalizeForMatching("  Yeah!  ")).toBe("yeah");
  });

  it("accepts disclaimer acknowledgments from natural speech", () => {
    expect(isDisclaimerAcknowledgment("yes")).toBe(true);
    expect(isDisclaimerAcknowledgment("Yes.")).toBe(true);
    expect(isDisclaimerAcknowledgment("Yes?")).toBe(true);
    expect(isDisclaimerAcknowledgment("Yeah, I understand.")).toBe(true);
    expect(isDisclaimerAcknowledgment("okay I agree")).toBe(true);
    expect(isDisclaimerAcknowledgment("いいえ。")).toBe(false);
    expect(isDisclaimerAcknowledgment("what are the available slots")).toBe(
      false,
    );
  });

  it("accepts confirm yes with punctuation", () => {
    expect(isConfirmYes("yes.")).toBe(true);
    expect(isConfirmYes("Sure!")).toBe(true);
  });
});
