import { describe, expect, it } from "vitest";
import { ConversationState } from "@voice-agent/shared";
import { createDemoApp, parseDemoJson } from "./helpers.js";

describe("e2e demo HTTP API", () => {
  it("runs full book flow via HTTP with mock voice adapters", async () => {
    const app = createDemoApp({ useConfig: false, useMockLlm: true, useMockVoice: true });

    const started = await app.handleRequest({
      method: "POST",
      pathname: "/sessions",
    });
    expect(started.status).toBe(200);
    const startBody = parseDemoJson(started.body);
    expect(startBody.state).toBe(ConversationState.DISCLAIMER);

    const steps = ["yes", "1", "tomorrow morning", "1", "yes"];
    let sessionId = startBody.sessionId as string;
    let lastBody: Record<string, unknown> = startBody;

    for (const userText of steps) {
      const turn = await app.handleRequest({
        method: "POST",
        pathname: `/sessions/${sessionId}/turns`,
        body: JSON.stringify({ userText }),
      });
      lastBody = parseDemoJson(turn.body);
      sessionId = (lastBody.session as { sessionId: string }).sessionId;
    }

    expect(lastBody.state).toBe(ConversationState.HANDOFF);
    expect((lastBody.session as { bookingCode: string }).bookingCode).toMatch(
      /^NL-[A-Z2-9]{4}$/,
    );

    const snapshot = await app.handleRequest({
      method: "GET",
      pathname: `/sessions/${sessionId}`,
    });
    const snapshotBody = parseDemoJson(snapshot.body);
    expect(snapshotBody.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);

    const health = await app.handleRequest({ method: "GET", pathname: "/health" });
    const healthBody = parseDemoJson(health.body);
    expect(healthBody.status).toBe("ok");
    expect(healthBody.metrics.counters).toBeDefined();
  });
});
