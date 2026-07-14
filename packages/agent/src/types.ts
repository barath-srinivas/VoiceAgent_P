import type { CallSession } from "@voice-agent/shared";

export interface AgentResponse {
  text: string;
}

export interface TurnResult {
  session: CallSession;
  response: AgentResponse;
}

export class SessionNotFoundError extends Error {
  constructor(sessionId: string) {
    super(`Session not found: ${sessionId}`);
    this.name = "SessionNotFoundError";
  }
}
