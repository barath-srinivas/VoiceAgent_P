import type { DialogueManager } from "@voice-agent/agent";
import { ConversationState, type CallSession } from "@voice-agent/shared";
import type { Logger, Metrics } from "@voice-agent/observability";
import type { SttAdapter } from "./stt/stt-adapter.interface.js";
import type { TtsAdapter } from "./tts/tts-adapter.interface.js";

export type VoiceStartResult = {
  sessionId: string;
  greeting: string;
  state: ConversationState;
  audio: ArrayBuffer;
};

export type VoiceTurnResult = {
  userText: string;
  agentText: string;
  state: ConversationState;
  audio: ArrayBuffer;
  session: CallSession;
};

const TERMINAL_STATES = new Set<ConversationState>([
  ConversationState.HANDOFF,
  ConversationState.HANDOFF_WAITLIST,
  ConversationState.CLOSED,
]);

export class VoiceSessionController {
  constructor(
    private dialogueManager: DialogueManager,
    private stt: SttAdapter,
    private tts: TtsAdapter,
    private logger?: Logger,
    private metrics?: Metrics,
  ) {}

  async startSession(): Promise<VoiceStartResult> {
    const { session, response } = await this.dialogueManager.startSession();
    const audio = await this.tts.synthesize(response.text);
    this.recordTurn(session, response.text);
    return {
      sessionId: session.sessionId,
      greeting: response.text,
      state: session.state,
      audio,
    };
  }

  async processTextTurn(
    sessionId: string,
    userText: string,
  ): Promise<VoiceTurnResult> {
    const { session, response } = await this.dialogueManager.processTurn(
      sessionId,
      userText,
    );
    const audio = await this.tts.synthesize(response.text);
    this.recordTurn(session, response.text, userText);
    return {
      userText,
      agentText: response.text,
      state: session.state,
      audio,
      session,
    };
  }

  async processAudioTurn(
    sessionId: string,
    audioInput: Blob | ArrayBuffer | Uint8Array,
  ): Promise<VoiceTurnResult> {
    const rawText = await this.stt.transcribe(audioInput);
    const userText = rawText.trim();
    return this.processTextTurn(sessionId, userText);
  }

  isTerminal(state: ConversationState): boolean {
    return TERMINAL_STATES.has(state);
  }

  private recordTurn(
    session: CallSession,
    agentText: string,
    userText?: string,
  ) {
    const intent = session.activeIntent ?? "unknown";
    this.metrics?.increment("voice_turns_total", {
      intent,
      state: session.state,
    });

    const logFields: Record<string, unknown> = {
      sessionId: session.sessionId,
      state: session.state,
      intent: session.activeIntent,
      turnCount: session.turnCount,
    };

    if (userText !== undefined) {
      logFields.userTextLength = userText.length;
    }

    this.logger?.info("turn_processed", logFields);

    if (
      session.state === ConversationState.HANDOFF &&
      session.bookingCode
    ) {
      this.metrics?.increment("bookings_confirmed_total", {
        topic: session.topic ?? "unknown",
      });
      this.logger?.info("booking_confirmed", {
        sessionId: session.sessionId,
        bookingCode: session.bookingCode,
        eventId: session.calendarEventId,
      });
    }

    if (session.state === ConversationState.HANDOFF_WAITLIST && session.bookingCode) {
      this.metrics?.increment("waitlist_total");
      this.logger?.info("waitlist_confirmed", {
        sessionId: session.sessionId,
        bookingCode: session.bookingCode,
      });
    }

    if (agentText.includes("cannot provide investment advice")) {
      this.metrics?.increment("compliance_blocks_total", { type: "advice" });
    }

    if (agentText.includes("do not share personal details")) {
      this.metrics?.increment("compliance_blocks_total", { type: "pii" });
    }
  }
}
