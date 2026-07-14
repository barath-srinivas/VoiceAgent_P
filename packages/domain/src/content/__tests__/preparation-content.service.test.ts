import { describe, expect, it } from "vitest";
import { ConsultationTopic } from "@voice-agent/shared";
import { PreparationContentService } from "../preparation-content.service.js";

describe("PreparationContentService", () => {
  const service = new PreparationContentService();

  it("returns topic-specific items without PII", () => {
    const guide = service.getForTopic(ConsultationTopic.STATEMENTS_TAX);

    expect(guide.items).toContain("Annual statements");
    expect(guide.items.join(" ")).not.toMatch(/@|phone|email|\d{10}/i);
    expect(guide.educationalLinks.length).toBeGreaterThan(0);
  });

  it("formats a spoken response with educational links", () => {
    const text = service.formatResponse(
      ConsultationTopic.KYC_ONBOARDING,
      "KYC / Onboarding",
    );

    expect(text).toContain("Government-issued photo ID");
    expect(text).toContain("Educational resources:");
    expect(text).toContain("not investment advice");
  });
});
