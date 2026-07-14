import {
  ConversationState,
  Intent,
  type CallSession,
} from "@voice-agent/shared";
import type { SessionStore } from "./session-store.js";

export class SessionManager {
  constructor(private store: SessionStore) {}

  createSession(): CallSession {
    const session: CallSession = {
      sessionId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      state: ConversationState.GREET,
      activeIntent: Intent.BOOK_NEW,
      disclaimerAcknowledged: false,
      topic: null,
      timePreference: null,
      offeredSlots: [],
      selectedSlot: null,
      bookingCode: null,
      secureLinkUrl: null,
      calendarEventId: null,
      timezone: "Asia/Kolkata",
      turnCount: 0,
      lastAgentPrompt: null,
      metadata: {},
    };
    this.store.save(session);
    return session;
  }

  get(sessionId: string): CallSession | undefined {
    return this.store.get(sessionId);
  }

  update(session: CallSession): void {
    this.store.save(session);
  }

  delete(sessionId: string): void {
    this.store.delete(sessionId);
  }
}
