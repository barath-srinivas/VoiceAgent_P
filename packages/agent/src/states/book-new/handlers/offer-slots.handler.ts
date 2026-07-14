import { ConversationState, type CallSession } from "@voice-agent/shared";

import { RESPONSES } from "../../../prompts/scripted-responses.js";

import type { CalendarSlotService } from "../../../calendar/calendar-slot.service.js";

import type { LlmClient } from "../../../llm/llm-client.interface.js";

import {

  TransitionAction,

  type ParseResult,

  type StateHandler,

} from "../../state-handler.interface.js";



const CONFIDENCE_THRESHOLD = 0.6;



export class OfferSlotsHandler implements StateHandler {

  readonly state = ConversationState.OFFER_SLOTS;



  constructor(

    private calendar: CalendarSlotService,

    private llm: LlmClient,

  ) {}



  ensureOfferedSlots(session: CallSession): TransitionAction | null {

    if (session.offeredSlots.length > 0) {

      return null;

    }



    if (!session.timePreference) {

      return TransitionAction.STAY;

    }



    const slots = this.calendar.getAvailableSlots(session.timePreference, 2);

    if (slots.length === 0) {

      return TransitionAction.BRANCH_WAITLIST;

    }



    session.offeredSlots = slots;

    return null;

  }



  async parseInput(input: string, session: CallSession): Promise<ParseResult> {

    const extraction = await this.llm.extractSlotChoice(

      input,

      session.offeredSlots,

    );



    if (extraction.choice === "neither") {

      return {

        action: TransitionAction.RETRY,

        patch: { offeredSlots: [], selectedSlot: null },

      };

    }



    if (

      extraction.choice === 1 &&

      extraction.confidence >= CONFIDENCE_THRESHOLD &&

      session.offeredSlots[0]

    ) {

      return {

        action: TransitionAction.ADVANCE,

        patch: { selectedSlot: session.offeredSlots[0] },

      };

    }



    if (

      extraction.choice === 2 &&

      extraction.confidence >= CONFIDENCE_THRESHOLD &&

      session.offeredSlots[1]

    ) {

      return {

        action: TransitionAction.ADVANCE,

        patch: { selectedSlot: session.offeredSlots[1] },

      };

    }



    return { action: TransitionAction.STAY };

  }



  async buildPrompt(session: CallSession) {

    if (session.offeredSlots.length === 0) {

      return { text: RESPONSES.offerSlotsChecking() };

    }



    if (session.offeredSlots.length === 1) {

      const template = `I have one available slot in IST:\n${session.offeredSlots[0]!.label}\nWould you like option 1?`;

      const text = await this.llm.phraseResponse("offer_slots_prompt", {

        template,

      });

      return { text };

    }



    const template = RESPONSES.offerSlots([

      session.offeredSlots[0]!.label,

      session.offeredSlots[1]!.label,

    ]);

    const text = await this.llm.phraseResponse("offer_slots_prompt", {

      template,

    });

    return { text };

  }

}

