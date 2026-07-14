import { ConversationState, type CallSession } from "@voice-agent/shared";

const DISCLAIMER_EXEMPT_STATES = new Set<ConversationState>([
  ConversationState.GREET,
  ConversationState.DISCLAIMER,
  ConversationState.RESCHEDULE_IDENTIFY,
  ConversationState.RESCHEDULE_FETCH,
  ConversationState.CANCEL_IDENTIFY,
  ConversationState.CANCEL_CONFIRM,
  ConversationState.PREP_TOPIC,
  ConversationState.PREP_RESPOND,
  ConversationState.AVAIL_QUERY,
  ConversationState.AVAIL_PRESENT,
  ConversationState.CLOSED,
  ConversationState.HANDOFF,
  ConversationState.HANDOFF_WAITLIST,
]);

export class DisclaimerEnforcer {
  canProceed(session: CallSession): boolean {
    if (session.disclaimerAcknowledged) {
      return true;
    }

    return DISCLAIMER_EXEMPT_STATES.has(session.state);
  }

  requiresDisclaimer(session: CallSession): boolean {
    return (
      session.state === ConversationState.TOPIC && !session.disclaimerAcknowledged
    );
  }
}
