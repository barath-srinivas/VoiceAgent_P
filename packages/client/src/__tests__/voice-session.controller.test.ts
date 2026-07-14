import { describe, expect, it } from "vitest";
import { ConversationState } from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";
import { createLogger, Metrics } from "@voice-agent/observability";
import { MockSttAdapter } from "../stt/mock-stt.adapter.js";
import { MockTtsAdapter } from "../tts/mock-tts.adapter.js";
import { VoiceSessionController } from "../voice-session.controller.js";

describe("VoiceSessionController", () => {
  it("runs a voice session with mock STT/TTS adapters", async () => {
    const dm = createDialogueManager({ useConfig: false, useMockLlm: true });
    const stt = new MockSttAdapter();
    const tts = new MockTtsAdapter();
    const metrics = new Metrics();
    const logger = createLogger("error");

    const voice = new VoiceSessionController(dm, stt, tts, logger, metrics);

    const started = await voice.startSession();
    expect(started.greeting).toContain("Welcome");

    const turn = await voice.processTextTurn(started.sessionId, "yes");
    expect(turn.agentText.length).toBeGreaterThan(0);
    expect(tts.spoken.length).toBeGreaterThan(0);

    const audioTurn = await voice.processAudioTurn(started.sessionId, "yes");
    expect(audioTurn.userText).toBe("yes");

    const snapshot = metrics.getSnapshot();
    expect(Object.keys(snapshot.counters).some((key) => key.startsWith("voice_turns_total"))).toBe(true);
  });

  it("detects terminal conversation states", () => {
    const dm = createDialogueManager({ useConfig: false });
    const voice = new VoiceSessionController(
      dm,
      new MockSttAdapter(),
      new MockTtsAdapter(),
    );

    expect(voice.isTerminal(ConversationState.HANDOFF)).toBe(true);
    expect(voice.isTerminal(ConversationState.TOPIC)).toBe(false);
  });
});
