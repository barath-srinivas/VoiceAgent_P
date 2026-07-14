import { describe, expect, it } from "vitest";
import { BOOKING_CODE_PATTERN } from "@voice-agent/shared";
import { formatTextForSpeech } from "../tts/format-for-speech.js";

describe("formatTextForSpeech", () => {
  it("spells out booking codes for TTS", () => {
    const text = "Your booking code is NL-A742. Visit the portal.";
    const spoken = formatTextForSpeech(text);
    expect(spoken).toContain("N L dash A 7 4 2");
    expect(BOOKING_CODE_PATTERN.test("NL-A742")).toBe(true);
  });
});
