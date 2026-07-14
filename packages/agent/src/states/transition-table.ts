import { ConversationState } from "@voice-agent/shared";
import { TransitionAction } from "./state-handler.interface.js";

export function resolveBookNewTransition(
  currentState: ConversationState,
  action: TransitionAction,
): ConversationState {
  switch (currentState) {
    case ConversationState.GREET:
      return ConversationState.DISCLAIMER;

    case ConversationState.DISCLAIMER:
      return action === TransitionAction.ADVANCE
        ? ConversationState.TOPIC
        : ConversationState.DISCLAIMER;

    case ConversationState.TOPIC:
      return action === TransitionAction.ADVANCE
        ? ConversationState.TIME_PREF
        : ConversationState.TOPIC;

    case ConversationState.TIME_PREF:
      return action === TransitionAction.ADVANCE
        ? ConversationState.OFFER_SLOTS
        : ConversationState.TIME_PREF;

    case ConversationState.OFFER_SLOTS:
      if (action === TransitionAction.ADVANCE) {
        return ConversationState.CONFIRM;
      }
      if (action === TransitionAction.RETRY) {
        return ConversationState.TIME_PREF;
      }
      if (action === TransitionAction.BRANCH_WAITLIST) {
        return ConversationState.WAITLIST;
      }
      return ConversationState.OFFER_SLOTS;

    case ConversationState.CONFIRM:
      if (action === TransitionAction.ADVANCE) {
        return ConversationState.ORCHESTRATE;
      }
      if (action === TransitionAction.RETRY) {
        return ConversationState.OFFER_SLOTS;
      }
      return ConversationState.CONFIRM;

    case ConversationState.ORCHESTRATE:
      return ConversationState.HANDOFF;

    case ConversationState.WAITLIST:
      return ConversationState.HANDOFF_WAITLIST;

    case ConversationState.HANDOFF:
    case ConversationState.HANDOFF_WAITLIST:
      return currentState;

    case ConversationState.RESCHEDULE_IDENTIFY:
      return action === TransitionAction.ADVANCE
        ? ConversationState.RESCHEDULE_FETCH
        : ConversationState.RESCHEDULE_IDENTIFY;

    case ConversationState.RESCHEDULE_FETCH:
      return action === TransitionAction.ADVANCE
        ? ConversationState.TIME_PREF
        : action === TransitionAction.REJECT
          ? ConversationState.RESCHEDULE_IDENTIFY
          : ConversationState.RESCHEDULE_FETCH;

    case ConversationState.CANCEL_IDENTIFY:
      return action === TransitionAction.ADVANCE
        ? ConversationState.CANCEL_CONFIRM
        : ConversationState.CANCEL_IDENTIFY;

    case ConversationState.CANCEL_CONFIRM:
      if (action === TransitionAction.ADVANCE || action === TransitionAction.RETRY) {
        return ConversationState.CLOSED;
      }
      return ConversationState.CANCEL_CONFIRM;

    case ConversationState.PREP_TOPIC:
      return action === TransitionAction.ADVANCE
        ? ConversationState.PREP_RESPOND
        : ConversationState.PREP_TOPIC;

    case ConversationState.AVAIL_QUERY:
      return action === TransitionAction.ADVANCE
        ? ConversationState.AVAIL_PRESENT
        : ConversationState.AVAIL_QUERY;

    case ConversationState.PREP_RESPOND:
    case ConversationState.AVAIL_PRESENT:
    case ConversationState.CLOSED:
      return currentState;

    default:
      return currentState;
  }
}

export const resolveAgentTransition = resolveBookNewTransition;
