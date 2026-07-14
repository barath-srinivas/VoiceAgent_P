import { describe, expect, it } from "vitest";
import { AdviceDetector } from "../advice-detector.js";

describe("AdviceDetector", () => {
  const detector = new AdviceDetector();

  it("detects investment advice requests", () => {
    expect(detector.detect("should i invest in this fund")).toBe(true);
    expect(detector.detect("which fund is best")).toBe(true);
    expect(detector.detect("can you recommend a stock")).toBe(true);
  });

  it("allows booking-related requests", () => {
    expect(detector.detect("book an appointment for KYC")).toBe(false);
  });
});
