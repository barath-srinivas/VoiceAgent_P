import { ConversationState, Intent, type CallSession } from "@voice-agent/shared";

import { TransitionAction } from "../states/state-handler.interface.js";

import type { AgentFsm } from "../states/agent.fsm.js";

import type { SessionManager } from "../session/session-manager.js";

import { ResponseBuilder } from "./response-builder.js";

import type { TurnResult } from "../types.js";

import { SessionNotFoundError } from "../types.js";

import type { ComplianceGuard } from "../compliance/compliance-guard.js";

import {

  IntentRouter,

  intentEntryState,

  isIntentSwitchPoint,

} from "../intents/intent-router.js";

import { EDUCATIONAL_LINKS_OFFER } from "../constants/compliance-messages.js";

import type { BookingOrchestrator } from "@voice-agent/domain";



export class DialogueManager {

  constructor(

    private sessionManager: SessionManager,

    private fsm: AgentFsm,

    private responseBuilder: ResponseBuilder,

    private compliance: ComplianceGuard,

    private intentRouter: IntentRouter,

    private orchestrator: BookingOrchestrator,

  ) {}



  async processTurn(sessionId: string, userText: string): Promise<TurnResult> {

    const session = this.sessionManager.get(sessionId);

    if (!session) {

      throw new SessionNotFoundError(sessionId);

    }



    const inputGuard = this.compliance.checkUserInput(userText, session);

    if (!inputGuard.allowed) {

      let text = inputGuard.response!;

      if (inputGuard.offerEducationalLinks) {

        text = `${text} ${EDUCATIONAL_LINKS_OFFER}`;

      }



      session.lastAgentPrompt = text;

      this.sessionManager.update(session);

      return { session, response: { text } };

    }



    const explicitSwitch = this.intentRouter.detectExplicitSwitch(userText);

    if (

      session.state === ConversationState.GREET ||

      isIntentSwitchPoint(session.state) ||

      (explicitSwitch !== null && explicitSwitch !== session.activeIntent)

    ) {

      const classification =

        explicitSwitch !== null

          ? { intent: explicitSwitch, confidence: 0.9, entities: {} }

          : this.intentRouter.classify(userText, session);



      session.activeIntent =

        classification.intent === Intent.UNKNOWN

          ? Intent.BOOK_NEW

          : classification.intent;

      session.state = intentEntryState(session.activeIntent);

    }



    const priorState = session.state;

    session.turnCount += 1;

    session.updatedAt = new Date().toISOString();



    const handler = this.fsm.getHandler(session.state);

    const parseResult = await handler.parseInput(userText, session);



    if (parseResult.patch) {

      Object.assign(session, parseResult.patch);

    }



    let nextState = this.fsm.resolveTransition(

      priorState,

      parseResult.action,

      session,

    );



    if (

      nextState === ConversationState.TOPIC &&

      !this.compliance.enforceDisclaimerGate(session)

    ) {

      nextState = ConversationState.DISCLAIMER;

    }



    if (nextState === ConversationState.OFFER_SLOTS) {

      const branch = this.fsm.offerSlotsHandler.ensureOfferedSlots(session);

      if (branch === TransitionAction.BRANCH_WAITLIST) {

        nextState = ConversationState.WAITLIST;

      }

    }



    let overrideResponse: string | undefined;



    if (nextState === ConversationState.RESCHEDULE_FETCH) {

      const booking = this.orchestrator.findBooking(session.bookingCode!);

      if (!booking) {

        nextState = ConversationState.RESCHEDULE_IDENTIFY;

        session.bookingCode = null;

        overrideResponse =

          "I couldn't find that booking code. Please check the code and try again.";

      } else {

        session.topic = booking.topic;

        session.calendarEventId = booking.calendarEventId;

        session.selectedSlot = null;

        session.offeredSlots = [];

        nextState = ConversationState.TIME_PREF;

      }

    }



    session.state = nextState;



    if (nextState === ConversationState.WAITLIST) {

      const result = await this.orchestrator.executeWaitlist(session);

      session.bookingCode = result.bookingCode;

      session.secureLinkUrl = result.secureLinkUrl;

      session.calendarEventId = result.eventId;

      session.state = ConversationState.HANDOFF_WAITLIST;

    }



    if (nextState === ConversationState.ORCHESTRATE) {

      if (session.activeIntent === Intent.RESCHEDULE) {

        await this.orchestrator.reschedule(

          session.bookingCode!,

          session.selectedSlot!,

        );

        session.metadata = {

          ...session.metadata,

          rescheduleComplete: session.selectedSlot!.label,

        };

        session.state = ConversationState.CLOSED;

      } else {

        const result = await this.orchestrator.executeConfirm(session);

        session.bookingCode = result.bookingCode;

        session.secureLinkUrl = result.secureLinkUrl;

        session.calendarEventId = result.eventId;

        session.state = ConversationState.HANDOFF;

      }

    }



    if (

      priorState === ConversationState.CANCEL_CONFIRM &&

      session.state === ConversationState.CLOSED

    ) {

      if (parseResult.action === TransitionAction.ADVANCE) {

        await this.orchestrator.cancel(session.bookingCode!);

        session.metadata = { ...session.metadata, cancelComplete: true };

      } else if (parseResult.action === TransitionAction.RETRY) {

        session.metadata = { ...session.metadata, cancelKept: true };

      }

    }



    const promptHandler = this.fsm.getHandler(session.state);

    let response = await this.responseBuilder.build(

      promptHandler,

      session,

      parseResult,

      priorState,

    );



    if (overrideResponse) {

      response = { text: overrideResponse };

    }



    const outputGuard = this.compliance.checkAgentOutput(response.text);

    if (!outputGuard.allowed) {

      response.text = outputGuard.response!;

    }



    session.lastAgentPrompt = response.text;

    this.sessionManager.update(session);



    return { session, response };

  }



  getSession(sessionId: string): CallSession | null {
    return this.sessionManager.get(sessionId) ?? null;
  }

  createGreetSession(): CallSession {

    const session = this.sessionManager.createSession();

    this.sessionManager.update(session);

    return session;

  }



  async startSession(): Promise<TurnResult> {

    const session = this.sessionManager.createSession();

    const handler = this.fsm.getHandler(ConversationState.GREET);

    const response = await handler.buildPrompt(session);

    session.state = ConversationState.DISCLAIMER;

    session.activeIntent = Intent.BOOK_NEW;

    session.lastAgentPrompt = response.text;

    this.sessionManager.update(session);

    return { session, response };

  }

}


