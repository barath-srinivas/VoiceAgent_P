import { describe, expect, it } from "vitest";
import { PII_PATTERNS } from "@voice-agent/shared";
import { PiiDetector } from "../pii-detector.js";

describe("PiiDetector", () => {
  const detector = new PiiDetector();

  it.each([
    ["9876543210", PII_PATTERNS[0]],
    ["call me at 9876543210 today", PII_PATTERNS[0]],
    ["user@example.com", PII_PATTERNS[1]],
    ["email user.name@example.co.in", PII_PATTERNS[1]],
    ["account number 12345", PII_PATTERNS[2]],
    ["folio no: AB123", PII_PATTERNS[2]],
    ["pan number ABCDE1234F", PII_PATTERNS[2]],
    ["ABCDE1234F", PII_PATTERNS[3]],
  ])("detects PII in %s", (text, pattern) => {
    const result = detector.detect(text);
    expect(result.detected).toBe(true);
    expect(result.pattern).toBe(pattern.source);
  });

  it("returns clean result for safe text", () => {
    expect(detector.detect("I want to book KYC onboarding tomorrow")).toEqual({
      detected: false,
    });
  });

  it("covers every configured regex pattern", () => {
    const samples = [
      "9876543210",
      "user@example.com",
      "account number 12345",
      "ABCDE1234F",
    ];

    for (const [index, pattern] of PII_PATTERNS.entries()) {
      expect(pattern.test(samples[index]!)).toBe(true);
      expect(detector.detect(samples[index]!).pattern).toBe(pattern.source);
    }
  });
});
