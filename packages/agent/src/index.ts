import { InMemorySessionStore } from "./session/session-store.js";

import { SessionManager } from "./session/session-manager.js";

import { DialogueManager } from "./dialogue/dialogue-manager.js";

import { ResponseBuilder } from "./dialogue/response-builder.js";

import { AgentFsm } from "./states/agent.fsm.js";

import { ComplianceGuard } from "./compliance/compliance-guard.js";

import { IntentRouter } from "./intents/intent-router.js";

import {

  createMockCalendarService,

  createMockBookingOrchestrator,

  type MockCalendarService,

  type BookingOrchestrator,

} from "@voice-agent/domain";

import { loadConfig } from "@voice-agent/config";

import {

  createLlmClient,

  createLlmClientFromConfig,

} from "./llm/create-llm-client.js";

import type { LlmClient } from "./llm/llm-client.interface.js";



const DEFAULT_REFERENCE_DATE = new Date("2026-06-29T06:00:00.000Z");



export type CreateDialogueManagerOptions = {

  calendar?: MockCalendarService;

  emptyMode?: boolean;

  fixturePath?: string;

  referenceDate?: Date;

  useConfig?: boolean;

  compliance?: ComplianceGuard;

  intentRouter?: IntentRouter;

  llm?: LlmClient;

  useMockLlm?: boolean;

  orchestrator?: BookingOrchestrator;

};



export function createDialogueManager(

  options: CreateDialogueManagerOptions = {},

): DialogueManager {

  const config = options.useConfig === false ? null : loadConfig();



  const calendar =

    options.calendar ??

    createMockCalendarService({

      fixturePath: options.fixturePath ?? config?.mockCalendarFixturePath,

      emptyMode: options.emptyMode ?? config?.mockCalendarEmptyMode ?? false,

      referenceDate:
        options.referenceDate ??
        (options.useConfig === false ? DEFAULT_REFERENCE_DATE : new Date()),

    });



  const llm =

    options.llm ??

    (config

      ? createLlmClientFromConfig(config)

      : createLlmClient({ useMock: options.useMockLlm ?? true }));



  const store = new InMemorySessionStore();

  const sessionManager = new SessionManager(store);

  const orchestrator =
    options.orchestrator ??
    createMockBookingOrchestrator({
      bookingCodePrefix: config?.bookingCodePrefix ?? "NL",
      secureLinkBaseUrl:
        config?.secureLinkBaseUrl ?? "https://portal.example.com/complete",
      secureLinkTtlHours: config?.secureLinkTtlHours ?? 72,
      advisorEmail: config?.advisorEmail ?? "advisor@example.com",
    });

  const fsm = new AgentFsm(calendar, llm, orchestrator.getRepository());

  const responseBuilder = new ResponseBuilder();

  const compliance = options.compliance ?? new ComplianceGuard();

  const intentRouter = options.intentRouter ?? new IntentRouter();

  return new DialogueManager(
    sessionManager,
    fsm,
    responseBuilder,
    compliance,
    intentRouter,
    orchestrator,
  );
}



export { DialogueManager } from "./dialogue/dialogue-manager.js";

export { SessionManager } from "./session/session-manager.js";

export { InMemorySessionStore } from "./session/session-store.js";

export { AgentFsm, BookNewFsm } from "./states/agent.fsm.js";

export { ComplianceGuard } from "./compliance/compliance-guard.js";

export { PiiDetector } from "./compliance/pii-detector.js";

export { AdviceDetector } from "./compliance/advice-detector.js";

export { DisclaimerEnforcer } from "./compliance/disclaimer-enforcer.js";

export { IntentRouter, intentEntryState, isIntentSwitchPoint } from "./intents/intent-router.js";

export { scoreIntent, INTENT_PATTERNS } from "./intents/keyword-classifier.js";

export { TransitionAction } from "./states/state-handler.interface.js";

export { resolveBookNewTransition, resolveAgentTransition } from "./states/transition-table.js";

export { matchTopic } from "./states/book-new/handlers/topic.handler.js";

export { parseTimePreference } from "./states/book-new/handlers/time-pref.handler.js";

export type { CalendarSlotService } from "./calendar/calendar-slot.service.js";

export type { TurnResult, AgentResponse } from "./types.js";

export { SessionNotFoundError } from "./types.js";

export type {

  LlmClient,

  TopicExtraction,

  TimePreferenceExtraction,

  SlotChoiceExtraction,

  BookingCodeExtraction,

  ResponseTemplate,

} from "./llm/llm-client.interface.js";

export { MockLlmClient } from "./llm/mock-llm.client.js";

export { OpenAiLlmClient } from "./llm/openai-llm.client.js";

export {

  createLlmClient,

  createLlmClientFromConfig,

} from "./llm/create-llm-client.js";

export {

  extractTopicFromText,

  extractTimePreferenceFromText,

  extractSlotChoiceFromText,

  extractBookingCodeFromText,

} from "./llm/mock-llm.client.js";

