import {
  ConversationState,
  Intent,
  type CallSession,
  type IntentClassification,
} from "@voice-agent/shared";
import { scoreIntent } from "./keyword-classifier.js";

const EXPLICIT_SWITCH_PATTERNS: RegExp[] = [
  /reschedule|change.*slot|move.*appointment/i,
  /cancel|cancel booking/i,
  /what.*(bring|prepare|need|documents)/i,
  /when.*available|availability|open slots|hours/i,
  /book|schedule|appointment|new booking/i,
];

export function intentEntryState(intent: Intent): ConversationState {
  switch (intent) {
    case Intent.BOOK_NEW:
      return ConversationState.DISCLAIMER;
    case Intent.RESCHEDULE:
      return ConversationState.RESCHEDULE_IDENTIFY;
    case Intent.CANCEL:
      return ConversationState.CANCEL_IDENTIFY;
    case Intent.WHAT_TO_PREPARE:
      return ConversationState.PREP_TOPIC;
    case Intent.CHECK_AVAILABILITY:
      return ConversationState.AVAIL_QUERY;
    case Intent.UNKNOWN:
    default:
      return ConversationState.DISCLAIMER;
  }
}

export function isIntentSwitchPoint(state: ConversationState): boolean {
  return (
    state === ConversationState.GREET ||
    state === ConversationState.HANDOFF ||
    state === ConversationState.HANDOFF_WAITLIST ||
    state === ConversationState.CLOSED
  );
}

export class IntentRouter {
  classify(input: string, session: CallSession): IntentClassification {
    const explicitSwitch = this.detectExplicitSwitch(input);
    if (explicitSwitch) {
      return {
        intent: explicitSwitch,
        confidence: 0.9,
        entities: {},
      };
    }

    if (session.activeIntent && session.state !== ConversationState.GREET) {
      return {
        intent: session.activeIntent,
        confidence: 1,
        entities: {},
      };
    }

    const { intent, score } = scoreIntent(input);
    return {
      intent,
      confidence: score > 0 ? 0.8 : 0.2,
      entities: {},
    };
  }

  detectExplicitSwitch(input: string): Intent | null {
    if (!EXPLICIT_SWITCH_PATTERNS.some((pattern) => pattern.test(input))) {
      return null;
    }

    const { intent, score } = scoreIntent(input);
    return score > 0 ? intent : null;
  }
}
