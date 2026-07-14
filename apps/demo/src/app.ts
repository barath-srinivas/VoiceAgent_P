import { createDialogueManager } from "@voice-agent/agent";
import {
  VoiceSessionController,
  createVoiceAdapters,
} from "@voice-agent/client";
import { loadConfig } from "@voice-agent/config";
import { createLogger, Metrics } from "@voice-agent/observability";
import type { CallSession } from "@voice-agent/shared";

export type DemoAppOptions = {
  useConfig?: boolean;
  useMockLlm?: boolean;
  useMockVoice?: boolean;
};

export type DemoRequest = {
  method: string;
  pathname: string;
  body?: string;
  contentType?: string;
};

export type DemoResponse = {
  status: number;
  headers: Record<string, string>;
  body: string | Buffer;
};

function json(data: unknown, status = 200): DemoResponse {
  return {
    status,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  };
}

function toSessionSnapshot(session: CallSession) {
  return {
    sessionId: session.sessionId,
    state: session.state,
    activeIntent: session.activeIntent,
    disclaimerAcknowledged: session.disclaimerAcknowledged,
    topic: session.topic,
    timePreference: session.timePreference,
    offeredSlots: session.offeredSlots.map((slot) => ({
      id: slot.id,
      label: slot.label,
    })),
    selectedSlot: session.selectedSlot
      ? { id: session.selectedSlot.id, label: session.selectedSlot.label }
      : null,
    bookingCode: session.bookingCode,
    secureLinkUrl: session.secureLinkUrl,
    calendarEventId: session.calendarEventId,
    turnCount: session.turnCount,
    updatedAt: session.updatedAt,
  };
}

export function createDemoApp(options: DemoAppOptions = {}) {
  const useConfig = options.useConfig !== false;
  const config = useConfig
    ? loadConfig()
    : loadConfig({
        env: {
          USE_MOCK_OPENAI: "true",
          USE_MOCK_GOOGLE: "true",
          LOG_LEVEL: "info",
        },
      });

  const logger = createLogger(config.logLevel);
  const metrics = new Metrics();
  const dialogueManager = createDialogueManager({
    useConfig,
    useMockLlm: options.useMockLlm ?? config.useMockOpenai,
  });

  const voiceAdapters = createVoiceAdapters({
    useMock: options.useMockVoice ?? config.useMockOpenai,
    apiKey: config.openai.apiKey,
    sttModel: config.openai.sttModel,
    ttsModel: config.openai.ttsModel,
    ttsVoice: config.openai.ttsVoice as "nova",
  });

  const voice = new VoiceSessionController(
    dialogueManager,
    voiceAdapters.stt,
    voiceAdapters.tts,
    logger,
    metrics,
  );

  async function handleRequest(request: DemoRequest): Promise<DemoResponse> {
    const { method, pathname } = request;

    if (method === "GET" && pathname === "/health") {
      return json({
        status: "ok",
        mockOpenai: config.useMockOpenai,
        mockGoogle: config.useMockGoogle,
        metrics: metrics.getSnapshot(),
      });
    }

    if (method === "POST" && pathname === "/sessions") {
      const started = await voice.startSession();
      return json({
        sessionId: started.sessionId,
        greeting: started.greeting,
        state: started.state,
        audioBase64: Buffer.from(started.audio).toString("base64"),
      });
    }

    const sessionMatch = pathname.match(/^\/sessions\/([^/]+)$/);
    if (method === "GET" && sessionMatch) {
      const sessionId = sessionMatch[1]!;
      const session = dialogueManager.getSession(sessionId);
      if (!session) {
        return json({ error: "session_not_found" }, 404);
      }
      return json(toSessionSnapshot(session));
    }

    const turnMatch = pathname.match(/^\/sessions\/([^/]+)\/turns$/);
    if (method === "POST" && turnMatch) {
      const sessionId = turnMatch[1]!;
      const payload = JSON.parse(request.body ?? "{}") as { userText?: string };
      if (!payload.userText) {
        return json({ error: "userText is required" }, 400);
      }

      const turn = await voice.processTextTurn(sessionId, payload.userText);
      return json({
        userText: turn.userText,
        agentText: turn.agentText,
        state: turn.state,
        audioBase64: Buffer.from(turn.audio).toString("base64"),
        session: toSessionSnapshot(turn.session),
      });
    }

    const audioTurnMatch = pathname.match(/^\/sessions\/([^/]+)\/audio-turns$/);
    if (method === "POST" && audioTurnMatch) {
      const sessionId = audioTurnMatch[1]!;
      const payload = JSON.parse(request.body ?? "{}") as {
        audioBase64?: string;
        userText?: string;
      };

      const turn = payload.userText
        ? await voice.processTextTurn(sessionId, payload.userText)
        : await voice.processAudioTurn(
            sessionId,
            Buffer.from(payload.audioBase64 ?? "", "base64"),
          );

      return json({
        userText: turn.userText,
        agentText: turn.agentText,
        state: turn.state,
        audioBase64: Buffer.from(turn.audio).toString("base64"),
        session: toSessionSnapshot(turn.session),
      });
    }

    return json({ error: "not_found" }, 404);
  }

  return {
    handleRequest,
    dialogueManager,
    voice,
    logger,
    metrics,
    config,
  };
}
