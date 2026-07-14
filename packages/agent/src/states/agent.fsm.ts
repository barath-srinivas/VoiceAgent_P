import { ConversationState } from "@voice-agent/shared";

import type { LlmClient } from "../llm/llm-client.interface.js";

import { GreetHandler } from "./book-new/handlers/greet.handler.js";

import { DisclaimerHandler } from "./book-new/handlers/disclaimer.handler.js";

import { TopicHandler } from "./book-new/handlers/topic.handler.js";

import { TimePrefHandler } from "./book-new/handlers/time-pref.handler.js";

import { OfferSlotsHandler } from "./book-new/handlers/offer-slots.handler.js";

import { ConfirmHandler } from "./book-new/handlers/confirm.handler.js";

import { HandoffHandler } from "./book-new/handlers/handoff.handler.js";

import { WaitlistHandler } from "./book-new/handlers/waitlist.handler.js";

import { HandoffWaitlistHandler } from "./book-new/handlers/handoff-waitlist.handler.js";

import { RescheduleIdentifyHandler } from "./reschedule/identify.handler.js";

import { RescheduleFetchHandler } from "./reschedule/fetch.handler.js";

import { CancelIdentifyHandler } from "./cancel/identify.handler.js";

import { CancelConfirmHandler } from "./cancel/confirm.handler.js";

import { PrepTopicHandler } from "./prepare/topic.handler.js";

import { PrepRespondHandler } from "./prepare/respond.handler.js";

import {

  AvailPresentHandler,

  AvailQueryHandler,

} from "./availability/handlers.js";

import { ClosedHandler } from "./closed.handler.js";

import type { BookingRepository } from "@voice-agent/domain";

import type { CalendarSlotService } from "../calendar/calendar-slot.service.js";

import type { StateHandler } from "./state-handler.interface.js";

import { TransitionAction } from "./state-handler.interface.js";

import { resolveBookNewTransition } from "./transition-table.js";

import type { CallSession } from "@voice-agent/shared";



export class AgentFsm {

  private readonly handlers: Map<ConversationState, StateHandler>;

  readonly offerSlotsHandler: OfferSlotsHandler;



  constructor(calendar: CalendarSlotService, llm: LlmClient, bookingRepo: BookingRepository) {

    this.offerSlotsHandler = new OfferSlotsHandler(calendar, llm);

    const handlers: StateHandler[] = [

      new GreetHandler(),

      new DisclaimerHandler(),

      new TopicHandler(llm),

      new TimePrefHandler(llm),

      this.offerSlotsHandler,

      new ConfirmHandler(),

      new HandoffHandler(),

      new WaitlistHandler(),

      new HandoffWaitlistHandler(),

      new RescheduleIdentifyHandler(),

      new RescheduleFetchHandler(bookingRepo),

      new CancelIdentifyHandler(),

      new CancelConfirmHandler(),

      new PrepTopicHandler(llm),

      new PrepRespondHandler(),

      new AvailQueryHandler(),

      new AvailPresentHandler(calendar),

      new ClosedHandler(),

    ];



    this.handlers = new Map(

      handlers.map((handler) => [handler.state, handler]),

    );

  }



  getHandler(state: ConversationState): StateHandler {

    const handler = this.handlers.get(state);

    if (!handler) {

      throw new Error(`No handler registered for state: ${state}`);

    }

    return handler;

  }



  resolveTransition(

    currentState: ConversationState,

    action: TransitionAction,

    session: CallSession,

  ): ConversationState {

    if (

      currentState === ConversationState.OFFER_SLOTS &&

      action === TransitionAction.ADVANCE &&

      session.offeredSlots.length === 0

    ) {

      const branch = this.offerSlotsHandler.ensureOfferedSlots(session);

      if (branch === TransitionAction.BRANCH_WAITLIST) {

        return ConversationState.WAITLIST;

      }

    }



    return resolveBookNewTransition(currentState, action);

  }

}



export { AgentFsm as BookNewFsm };

