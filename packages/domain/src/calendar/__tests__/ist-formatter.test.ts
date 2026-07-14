import { describe, expect, it } from "vitest";
import { IstFormatter } from "../ist-formatter.js";

describe("IstFormatter", () => {
  const formatter = new IstFormatter();

  it("formats slot labels with IST suffix", () => {
    const label = formatter.formatSlotLabel(
      "2026-07-01T04:30:00.000Z",
      "2026-07-01T05:00:00.000Z",
    );

    expect(label).toContain("IST");
    expect(label).toContain("Wednesday, 1 July 2026, 10:00 AM");
    expect(label).toContain("10:30 AM");
  });

  it("formats booking codes for speech", () => {
    expect(formatter.formatForSpeech("NL-A742")).toBe("N L dash A 7 4 2");
  });
});
