import { describe, expect, it } from "vitest";
import { Metrics } from "../metrics.js";

describe("Metrics", () => {
  it("tracks counters and histograms", () => {
    const metrics = new Metrics();
    metrics.increment("voice_turns_total", { intent: "book_new", state: "TOPIC" });
    metrics.increment("bookings_confirmed_total", { topic: "kyc_onboarding" });
    metrics.observe("mcp_call_duration_ms", 42, { server: "calendar", tool: "create_hold" });

    const snapshot = metrics.getSnapshot();
    expect(snapshot.counters["voice_turns_total{intent=book_new,state=TOPIC}"]).toBe(1);
    expect(snapshot.histograms["mcp_call_duration_ms{server=calendar,tool=create_hold}"]?.avg).toBe(42);
  });
});
