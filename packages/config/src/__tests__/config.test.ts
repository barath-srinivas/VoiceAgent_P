import { describe, expect, it } from "vitest";
import { loadConfig } from "../index.js";

describe("loadConfig", () => {
  it("loads defaults when USE_MOCK_OPENAI is true", () => {
    const config = loadConfig({
      env: {
        USE_MOCK_OPENAI: "true",
      },
    });

    expect(config.timezone).toBe("Asia/Kolkata");
    expect(config.bookingCodePrefix).toBe("NL");
    expect(config.useMockOpenai).toBe(true);
    expect(config.openai.llmModel).toBe("gpt-4o-mini");
    expect(config.mcp.calendarServerCommand).toEqual([
      "node",
      "packages/mcp-servers/calendar/dist/index.js",
    ]);
  });

  it("requires OPENAI_API_KEY when USE_MOCK_OPENAI is false", () => {
    expect(() =>
      loadConfig({
        env: {
          USE_MOCK_OPENAI: "false",
        },
      }),
    ).toThrow(/OPENAI_API_KEY is required/);
  });

  it("parses comma-separated MCP commands", () => {
    const config = loadConfig({
      env: {
        USE_MOCK_OPENAI: "true",
        MCP_CALENDAR_COMMAND: "node,./custom-calendar.js",
      },
    });

    expect(config.mcp.calendarServerCommand).toEqual([
      "node",
      "./custom-calendar.js",
    ]);
  });

  it("loads Google pre-bookings doc id from env", () => {
    const config = loadConfig({
      env: {
        USE_MOCK_OPENAI: "true",
        GOOGLE_PREBOOKINGS_DOC_ID: "1nBLT61axQo5s3IAZEv9dDEf_E2BvfsFC91wkzIaaIXQ",
      },
    });

    expect(config.google.preBookingsDocId).toBe(
      "1nBLT61axQo5s3IAZEv9dDEf_E2BvfsFC91wkzIaaIXQ",
    );
    expect(config.useMockGoogle).toBe(true);
  });
});
