import { describe, expect, it } from "vitest";
import {
  BookingStatus,
  ConversationState,
  ConsultationTopic,
  Intent,
} from "@voice-agent/shared";
import { loadConfig } from "@voice-agent/config";

describe("workspace package exports", () => {
  it("imports all enums from @voice-agent/shared", () => {
    expect(ConversationState.DISCLAIMER).toBe("DISCLAIMER");
    expect(ConsultationTopic.STATEMENTS_TAX).toBe("STATEMENTS_TAX");
    expect(BookingStatus.WAITLIST).toBe("waitlist");
    expect(Intent.CHECK_AVAILABILITY).toBe("check_availability");
  });

  it("loads validated config from @voice-agent/config", () => {
    const config = loadConfig({ env: { USE_MOCK_OPENAI: "true" } });
    expect(config.timezone).toBe("Asia/Kolkata");
    expect(config.secureLinkTtlHours).toBe(72);
  });
});
