import type { ConversationState, CallSession } from "@voice-agent/shared";
import type { AgentResponse } from "../types.js";

export enum TransitionAction {
  ADVANCE = "ADVANCE",
  STAY = "STAY",
  REJECT = "REJECT",
  RETRY = "RETRY",
  BRANCH_WAITLIST = "BRANCH_WAITLIST",
}

export interface ParseResult {
  action: TransitionAction;
  patch?: Partial<CallSession>;
}

export interface StateHandler {
  readonly state: ConversationState;
  parseInput(
    input: string,
    session: CallSession,
  ): ParseResult | Promise<ParseResult>;
  buildPrompt(session: CallSession): AgentResponse | Promise<AgentResponse>;
}
