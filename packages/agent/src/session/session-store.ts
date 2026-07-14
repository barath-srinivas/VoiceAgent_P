import type { CallSession } from "@voice-agent/shared";

export interface SessionStore {
  save(session: CallSession): void;
  get(sessionId: string): CallSession | undefined;
  delete(sessionId: string): void;
}

export class InMemorySessionStore implements SessionStore {
  private readonly sessions = new Map<string, CallSession>();

  save(session: CallSession): void {
    this.sessions.set(session.sessionId, { ...session });
  }

  get(sessionId: string): CallSession | undefined {
    const session = this.sessions.get(sessionId);
    return session ? { ...session } : undefined;
  }

  delete(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}
