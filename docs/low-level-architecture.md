# Low-Level Architecture — Phase-Wise Implementation

This document translates `docs/architecture.md` into concrete modules, interfaces, file layout, and build phases. Each phase is independently testable and stacks on the previous one.

**Recommended stack:** TypeScript (Node.js 20+), `@modelcontextprotocol/sdk` for MCP, Zod for validation, Vitest for tests, **`openai` SDK (all-in-one)** for LLM + STT + TTS.

| Layer | Provider | Model |
|-------|----------|-------|
| LLM | OpenAI | `gpt-4o-mini` |
| STT | OpenAI | `gpt-4o-mini-transcribe` |
| TTS | OpenAI | `tts-1` (voice: `nova`) |

**Setup:** Follow `docs/openai-setup-guide.md` before Phase 4. For Google Calendar, Docs, and Gmail drafts (Phase 5+), follow `docs/google-setup-guide.md`. Mock adapters remain for CI (no API spend in tests).

---

## Phase Overview

```mermaid
gantt
    title Implementation Phases
    dateFormat X
    axisFormat %s

    section Foundation
    Phase 0 - Scaffold & Types     :p0, 0, 1
    section Core Flow
    Phase 1 - Session & Book FSM   :p1, 1, 2
    Phase 2 - Mock Calendar        :p2, 2, 3
    section Intelligence
    Phase 3 - Compliance & Intents :p3, 3, 4
    Phase 4 - LLM Integration      :p4, 4, 5
    section Orchestration
    Phase 5 - MCP Layer            :p5, 5, 6
    Phase 6 - Booking Pipeline     :p6, 6, 7
    section Completion
    Phase 7 - Secondary Intents    :p7, 7, 8
    Phase 8 - Voice I/O & E2E        :p8, 8, 9
```

| Phase | Name | Deliverable | Depends on |
|-------|------|-------------|------------|
| **0** | Project scaffold & domain types | Runnable monorepo, shared types, config | — |
| **1** | Session manager & book-new FSM (scripted) | Text CLI completes greet → confirm without MCP | 0 |
| **2** | Mock calendar & slot engine | Two-slot offer + waitlist trigger | 1 |
| **3** | Compliance guards & intent router | PII/advice blocked; 5 intents routed | 1 |
| **4** | LLM layer (OpenAI `gpt-4o-mini`) | Entity extraction + natural responses | 1, 3 |
| **5** | MCP servers & adapters | Three MCP tools callable from agent | 0, 2 |
| **6** | Booking orchestration pipeline | Full confirm → calendar + notes + email + link | 2, 5 |
| **7** | Secondary intents & waitlist E2E | Reschedule, cancel, prepare, availability | 3, 6 |
| **8** | Voice I/O (OpenAI STT + TTS), observability, demo | Browser mic demo + E2E test suite | 4, 6, 7 |

---

## Repository Layout (Target State)

```
voice-agent/
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── .env.example
│
├── packages/
│   ├── shared/                      # Phase 0
│   │   ├── src/
│   │   │   ├── types/
│   │   │   │   ├── session.ts
│   │   │   │   ├── booking.ts
│   │   │   │   ├── calendar.ts
│   │   │   │   └── intents.ts
│   │   │   ├── enums/
│   │   │   │   ├── consultation-topic.ts
│   │   │   │   ├── conversation-state.ts
│   │   │   │   └── booking-status.ts
│   │   │   ├── constants/
│   │   │   │   ├── topics.ts
│   │   │   │   ├── disclaimers.ts
│   │   │   │   └── compliance-patterns.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── domain/                      # Phases 2, 6
│   │   ├── src/
│   │   │   ├── calendar/
│   │   │   │   ├── mock-calendar.service.ts
│   │   │   │   ├── slot-ranker.ts
│   │   │   │   └── ist-formatter.ts
│   │   │   ├── booking/
│   │   │   │   ├── booking.service.ts
│   │   │   │   ├── booking-code.generator.ts
│   │   │   │   ├── booking.repository.ts
│   │   │   │   └── orchestrator.ts
│   │   │   ├── waitlist/
│   │   │   │   └── waitlist.service.ts
│   │   │   ├── secure-link/
│   │   │   │   └── secure-link.service.ts
│   │   │   └── content/
│   │   │       ├── preparation-content.service.ts
│   │   │       └── educational-links.ts
│   │   └── package.json
│   │
│   ├── agent/                       # Phases 1, 3, 4, 7
│   (continued in sections below)
```

---

# Phase 0 — Project Scaffold & Domain Types

## Goal

Establish the monorepo, shared types, configuration, and test harness. No conversation logic yet.

## Files to Create

```
packages/shared/src/enums/conversation-state.ts
packages/shared/src/enums/consultation-topic.ts
packages/shared/src/enums/booking-status.ts
packages/shared/src/types/session.ts
packages/shared/src/types/booking.ts
packages/shared/src/types/calendar.ts
packages/shared/src/types/intents.ts
packages/shared/src/constants/topics.ts
packages/shared/src/constants/disclaimers.ts
packages/shared/src/constants/compliance-patterns.ts
packages/config/src/index.ts
apps/cli/package.json                    # text REPL for dev
```

## Core Type Definitions

### `conversation-state.ts`

```typescript
export enum ConversationState {
  // book_new
  GREET = "GREET",
  DISCLAIMER = "DISCLAIMER",
  TOPIC = "TOPIC",
  TIME_PREF = "TIME_PREF",
  OFFER_SLOTS = "OFFER_SLOTS",
  CONFIRM = "CONFIRM",
  ORCHESTRATE = "ORCHESTRATE",
  HANDOFF = "HANDOFF",
  WAITLIST = "WAITLIST",
  HANDOFF_WAITLIST = "HANDOFF_WAITLIST",

  // reschedule
  RESCHEDULE_IDENTIFY = "RESCHEDULE_IDENTIFY",
  RESCHEDULE_FETCH = "RESCHEDULE_FETCH",

  // cancel
  CANCEL_IDENTIFY = "CANCEL_IDENTIFY",
  CANCEL_CONFIRM = "CANCEL_CONFIRM",
  CLOSED = "CLOSED",

  // informational
  PREP_TOPIC = "PREP_TOPIC",
  PREP_RESPOND = "PREP_RESPOND",
  AVAIL_QUERY = "AVAIL_QUERY",
  AVAIL_PRESENT = "AVAIL_PRESENT",
}
```

### `consultation-topic.ts`

```typescript
export enum ConsultationTopic {
  KYC_ONBOARDING = "KYC_ONBOARDING",
  SIP_MANDATES = "SIP_MANDATES",
  STATEMENTS_TAX = "STATEMENTS_TAX",
  WITHDRAWALS_TIMELINES = "WITHDRAWALS_TIMELINES",
  ACCOUNT_CHANGES_NOMINEE = "ACCOUNT_CHANGES_NOMINEE",
}

export const TOPIC_LABELS: Record<ConsultationTopic, string> = {
  [ConsultationTopic.KYC_ONBOARDING]: "KYC / Onboarding",
  [ConsultationTopic.SIP_MANDATES]: "SIP / Mandates",
  [ConsultationTopic.STATEMENTS_TAX]: "Statements / Tax Docs",
  [ConsultationTopic.WITHDRAWALS_TIMELINES]: "Withdrawals & Timelines",
  [ConsultationTopic.ACCOUNT_CHANGES_NOMINEE]: "Account Changes / Nominee",
};
```

### `intents.ts`

```typescript
export enum Intent {
  BOOK_NEW = "book_new",
  RESCHEDULE = "reschedule",
  CANCEL = "cancel",
  WHAT_TO_PREPARE = "what_to_prepare",
  CHECK_AVAILABILITY = "check_availability",
  UNKNOWN = "unknown",
}

export interface IntentClassification {
  intent: Intent;
  confidence: number;       // 0–1
  entities: Record<string, unknown>;
}
```

### `session.ts`

```typescript
export interface TimePreference {
  date?: string;              // ISO date or natural language resolved
  window?: "morning" | "afternoon" | "evening" | string;
  rawText?: string;
}

export interface CallSession {
  sessionId: string;
  createdAt: string;
  updatedAt: string;
  state: ConversationState;
  activeIntent: Intent | null;
  disclaimerAcknowledged: boolean;
  topic: ConsultationTopic | null;
  timePreference: TimePreference | null;
  offeredSlots: Slot[];
  selectedSlot: Slot | null;
  bookingCode: string | null;
  secureLinkUrl: string | null;
  calendarEventId: string | null;
  timezone: "Asia/Kolkata";
  turnCount: number;
  lastAgentPrompt: string | null;
  metadata: Record<string, unknown>;
}
```

### `calendar.ts`

```typescript
export interface Slot {
  id: string;
  start: string;              // ISO8601 UTC stored; display via IST
  end: string;
  label: string;              // "Tuesday, 1 July 2026, 10:00 AM IST"
  available: boolean;
}

export interface AvailabilityWindow {
  dayOfWeek: string;
  startTime: string;          // HH:mm IST
  endTime: string;
  label: string;
}
```

### `booking.ts`

```typescript
export enum BookingStatus {
  TENTATIVE = "tentative",
  WAITLIST = "waitlist",
  CANCELLED = "cancelled",
  RESCHEDULED = "rescheduled",
}

export interface BookingRecord {
  bookingCode: string;
  sessionId: string;
  topic: ConsultationTopic;
  slot: Slot | null;
  timePreference: TimePreference | null;
  status: BookingStatus;
  calendarEventId: string | null;
  secureLinkToken: string | null;
  createdAt: string;
  updatedAt: string;
}
```

## Configuration (`packages/config`)

```typescript
export interface AppConfig {
  timezone: "Asia/Kolkata";
  bookingCodePrefix: string;           // "NL"
  secureLinkBaseUrl: string;           // "https://portal.example.com/complete"
  secureLinkTtlHours: number;          // 72
  mockCalendarFixturePath: string;
  mockCalendarEmptyMode: boolean;      // force waitlist testing
  openai: {
    apiKey: string;                      // from OPENAI_API_KEY
    llmModel: string;                    // default: gpt-4o-mini
    sttModel: string;                    // default: gpt-4o-mini-transcribe
    ttsModel: string;                    // default: tts-1
    ttsVoice: string;                    // default: nova
  };
  useMockOpenai: boolean;                 // true in CI; false for local voice demo
  mcp: {
    calendarServerCommand: string[];
    notesServerCommand: string[];
    emailServerCommand: string[];
  };
  advisorEmail: string;
  logLevel: "debug" | "info" | "warn" | "error";
}
```

Load via `dotenv` + Zod schema validation at startup.

## Phase 0 Exit Criteria

- [ ] `pnpm install && pnpm build` succeeds
- [ ] Shared types exported and importable from `@voice-agent/shared`
- [ ] Config loads from `.env` with validation errors on missing required keys
- [ ] Vitest runs with one smoke test importing all enums

---

# Phase 1 — Session Manager & Book-New FSM (Scripted)

## Goal

Implement the turn loop and deterministic book-new state machine using **fixed script templates** (no LLM). Validate flow via text CLI.

## Module Layout

```
packages/agent/src/
├── session/
│   ├── session-manager.ts
│   └── session-store.ts          # in-memory Map<sessionId, CallSession>
├── dialogue/
│   ├── dialogue-manager.ts
│   └── response-builder.ts
├── states/
│   ├── state-handler.interface.ts
│   ├── book-new/
│   │   ├── book-new.fsm.ts
│   │   └── handlers/
│   │       ├── greet.handler.ts
│   │       ├── disclaimer.handler.ts
│   │       ├── topic.handler.ts
│   │       ├── time-pref.handler.ts
│   │       ├── offer-slots.handler.ts  # stub: hardcoded slots Phase 1
│   │       ├── confirm.handler.ts
│   │       └── handoff.handler.ts      # stub: fake code Phase 1
│   └── transition-table.ts
└── prompts/
    └── scripted-responses.ts     # static strings per state
```

## Session Manager

```typescript
// session-manager.ts
export class SessionManager {
  constructor(private store: SessionStore) {}

  createSession(): CallSession {
    const session: CallSession = {
      sessionId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      state: ConversationState.GREET,
      activeIntent: Intent.BOOK_NEW,
      disclaimerAcknowledged: false,
      topic: null,
      timePreference: null,
      offeredSlots: [],
      selectedSlot: null,
      bookingCode: null,
      secureLinkUrl: null,
      calendarEventId: null,
      timezone: "Asia/Kolkata",
      turnCount: 0,
      lastAgentPrompt: null,
      metadata: {},
    };
    this.store.save(session);
    return session;
  }

  get(sessionId: string): CallSession | undefined;
  update(session: CallSession): void;
  delete(sessionId: string): void;
}
```

## State Handler Interface

```typescript
export interface StateHandler {
  readonly state: ConversationState;

  /** Parse user input into structured outcome for transition logic */
  parseInput(input: string, session: CallSession): ParseResult;

  /** Build agent response for current state (before or after transition) */
  buildPrompt(session: CallSession): AgentResponse;
}

export interface ParseResult {
  action: TransitionAction;
  patch?: Partial<CallSession>;
}

export enum TransitionAction {
  ADVANCE = "ADVANCE",
  STAY = "STAY",
  REJECT = "REJECT",           // compliance or invalid input
  BRANCH_WAITLIST = "BRANCH_WAITLIST",
}
```

## Transition Table (Book New)

| Current State | Input / Condition | Next State | Session Patch |
|---------------|-------------------|------------|---------------|
| `GREET` | session start | `DISCLAIMER` | — |
| `DISCLAIMER` | ack keywords: yes, ok, agree, understood | `TOPIC` | `disclaimerAcknowledged: true` |
| `DISCLAIMER` | no ack | `DISCLAIMER` | reprompt |
| `TOPIC` | valid topic match | `TIME_PREF` | `topic` set |
| `TOPIC` | invalid | `TOPIC` | reprompt with topic list |
| `TIME_PREF` | date/window parsed | `OFFER_SLOTS` | `timePreference` set |
| `OFFER_SLOTS` | user picks slot 1 or 2 | `CONFIRM` | `selectedSlot` set |
| `OFFER_SLOTS` | neither works | `TIME_PREF` | clear offered slots |
| `OFFER_SLOTS` | no slots available | `WAITLIST` | — |
| `CONFIRM` | yes | `ORCHESTRATE` | — |
| `CONFIRM` | no | `OFFER_SLOTS` | clear selectedSlot |
| `ORCHESTRATE` | pipeline success | `HANDOFF` | code, url, eventId |
| `HANDOFF` | — | terminal | — |

## Dialogue Manager — Turn Loop

```typescript
export class DialogueManager {
  constructor(
    private sessionManager: SessionManager,
    private fsm: BookNewFsm,
    private responseBuilder: ResponseBuilder,
  ) {}

  async processTurn(sessionId: string, userText: string): Promise<TurnResult> {
    const session = this.sessionManager.get(sessionId);
    if (!session) throw new SessionNotFoundError(sessionId);

    session.turnCount += 1;
    session.updatedAt = new Date().toISOString();

    const handler = this.fsm.getHandler(session.state);
    const parseResult = handler.parseInput(userText, session);

    // Apply session patch from parser
    if (parseResult.patch) Object.assign(session, parseResult.patch);

    // Compute next state
    const nextState = this.fsm.resolveTransition(
      session.state,
      parseResult.action,
      session,
    );
    session.state = nextState;

    // Side effects for ORCHESTRATE deferred to Phase 6
    if (nextState === ConversationState.ORCHESTRATE) {
      // Phase 1 stub: assign fake code
      session.bookingCode = "NL-A742";
      session.secureLinkUrl = "https://portal.example.com/complete/stub-token";
      session.state = ConversationState.HANDOFF;
    }

    const response = handler.buildPrompt(session);
    session.lastAgentPrompt = response.text;
    this.sessionManager.update(session);

    return { session, response };
  }

  startSession(): TurnResult {
    const session = this.sessionManager.createSession();
    const handler = this.fsm.getHandler(ConversationState.GREET);
    const response = handler.buildPrompt(session);
    session.state = ConversationState.DISCLAIMER;
    session.lastAgentPrompt = response.text;
    this.sessionManager.update(session);
    return { session, response };
  }
}
```

## Scripted Response Templates

```typescript
// scripted-responses.ts
export const RESPONSES = {
  greet: () =>
    "Welcome to the Advisor Pre-Booking Assistant. I can help you schedule a tentative consultation with a human advisor.",

  disclaimer: () =>
    "Before we begin: this service is for informational purposes only and is not investment advice. Do you understand and agree to continue?",

  topicList: () =>
    `Which topic would you like to discuss?
    1. KYC / Onboarding
    2. SIP / Mandates
    3. Statements / Tax Docs
    4. Withdrawals & Timelines
    5. Account Changes / Nominee`,

  timePref: () =>
    "What day and time works best for you? All times are in Indian Standard Time, IST.",

  confirm: (session: CallSession) =>
    `Let me confirm: you want to discuss ${TOPIC_LABELS[session.topic!]} on ${session.selectedSlot!.label}. Is that correct?`,

  handoff: (session: CallSession) =>
    `Your booking code is ${session.bookingCode}. Please visit ${session.secureLinkUrl} to complete your contact details. Do not share phone or email on this call.`,
};
```

## Text CLI (`apps/cli`)

```typescript
// apps/cli/src/repl.ts
const dm = createDialogueManager();
let { session, response } = dm.startSession();
console.log("Agent:", response.text);

for await (const line of readLines()) {
  ({ session, response } = await dm.processTurn(session.sessionId, line));
  console.log("Agent:", response.text);
  if (session.state === ConversationState.HANDOFF) break;
}
```

## Phase 1 Exit Criteria

- [ ] CLI runs full book-new flow with scripted inputs
- [ ] Disclaimer gate blocks topic until acknowledged
- [ ] Invalid topic reprompts with list
- [ ] Confirm step repeats IST slot label
- [ ] Unit tests cover all transition table rows for book-new

---

# Phase 2 — Mock Calendar & Slot Engine

## Goal

Replace hardcoded slots with a mock calendar service, IST formatting, and ranking logic. Wire waitlist branch when zero slots match.

## Module Layout

```
packages/domain/src/calendar/
├── mock-calendar.service.ts
├── slot-ranker.ts
├── ist-formatter.ts
└── fixtures/
    └── default-slots.json

packages/domain/src/calendar/__tests__/
├── mock-calendar.service.test.ts
├── slot-ranker.test.ts
└── ist-formatter.test.ts
```

## Mock Calendar Fixture Format

```json
{
  "slots": [
    {
      "id": "slot-001",
      "start": "2026-07-01T04:30:00.000Z",
      "end": "2026-07-01T05:00:00.000Z",
      "available": true
    }
  ],
  "availabilityWindows": [
    {
      "dayOfWeek": "Monday",
      "startTime": "09:00",
      "endTime": "18:00",
      "label": "Mondays, 9:00 AM to 6:00 PM IST"
    }
  ]
}
```

## MockCalendarService

```typescript
export class MockCalendarService {
  constructor(
    private fixture: CalendarFixture,
    private istFormatter: IstFormatter,
    private ranker: SlotRanker,
  ) {}

  getAvailableSlots(
    preference: TimePreference,
    limit = 2,
  ): Slot[] {
    const available = this.fixture.slots.filter((s) => s.available);
    const ranked = this.ranker.rank(available, preference);
    return ranked.slice(0, limit).map((s) => ({
      ...s,
      label: this.istFormatter.formatSlotLabel(s.start, s.end),
    }));
  }

  getAvailabilityWindows(): AvailabilityWindow[] {
    return this.fixture.availabilityWindows;
  }

  holdSlot(slotId: string, title: string): { eventId: string } {
    const slot = this.fixture.slots.find((s) => s.id === slotId);
    if (!slot?.available) throw new SlotUnavailableError(slotId);
    slot.available = false;
    const eventId = `evt_${crypto.randomUUID().slice(0, 8)}`;
    this.heldEvents.set(eventId, { slotId, title });
    return { eventId };
  }

  releaseHold(eventId: string): void { /* ... */ }
  updateHold(eventId: string, newSlotId: string): void { /* ... */ }
}
```

## Slot Ranker Algorithm

```typescript
export class SlotRanker {
  rank(slots: RawSlot[], preference: TimePreference): RawSlot[] {
    const prefDate = preference.date ? parseISO(preference.date) : null;
    const windowHours = this.windowToHours(preference.window);

    return [...slots].sort((a, b) => {
      const scoreA = this.score(a, prefDate, windowHours);
      const scoreB = this.score(b, prefDate, windowHours);
      return scoreA - scoreB;
    });
  }

  private score(slot: RawSlot, prefDate: Date | null, windowHours: [number, number] | null): number {
    let score = 0;
    const slotStartIst = utcToZonedTime(slot.start, "Asia/Kolkata");

    if (prefDate) {
      score += Math.abs(differenceInDays(slotStartIst, prefDate)) * 100;
    }
    if (windowHours) {
      const hour = slotStartIst.getHours();
      if (hour < windowHours[0] || hour >= windowHours[1]) score += 50;
    }
    return score;
  }

  private windowToHours(window?: string): [number, number] | null {
    switch (window) {
      case "morning": return [9, 12];
      case "afternoon": return [12, 17];
      case "evening": return [17, 20];
      default: return null;
    }
  }
}
```

## IST Formatter

```typescript
export class IstFormatter {
  formatSlotLabel(startUtc: string, endUtc: string): string {
    const start = utcToZonedTime(parseISO(startUtc), "Asia/Kolkata");
    const end = utcToZonedTime(parseISO(endUtc), "Asia/Kolkata");
    return `${format(start, "EEEE, d MMMM yyyy, h:mm a")} to ${format(end, "h:mm a")} IST`;
  }

  formatForSpeech(bookingCode: string): string {
    // "NL-A742" → "N L dash A 7 4 2"
    return bookingCode
      .split("")
      .map((c) => (c === "-" ? "dash" : c))
      .join(" ");
  }
}
```

## Integration with Offer-Slots Handler

```typescript
// offer-slots.handler.ts (updated)
async handle(session: CallSession): Promise<ParseResult> {
  const slots = this.calendar.getAvailableSlots(session.timePreference!, 2);
  if (slots.length === 0) {
    return { action: TransitionAction.BRANCH_WAITLIST };
  }
  session.offeredSlots = slots;
  return { action: TransitionAction.STAY };
}

buildPrompt(session: CallSession): AgentResponse {
  if (session.offeredSlots.length === 0) {
    return { text: "Let me check availability..." };
  }
  const [s1, s2] = session.offeredSlots;
  return {
    text: `I have two available slots in IST:
    Option 1: ${s1.label}
    Option 2: ${s2.label}
    Which would you prefer, option 1 or option 2?`,
  };
}
```

## Phase 2 Exit Criteria

- [ ] Exactly 2 slots offered when matches exist
- [ ] Zero slots triggers `WAITLIST` state transition
- [ ] All slot labels include "IST"
- [ ] `mockCalendarEmptyMode` config returns no slots for waitlist testing
- [ ] Hold/release updates fixture availability

---

# Phase 3 — Compliance Guards & Intent Router

## Goal

Add pre/post input guards and route utterances to the correct intent FSM before state processing.

## Module Layout

```
packages/agent/src/compliance/
├── compliance-guard.ts
├── pii-detector.ts
├── advice-detector.ts
├── disclaimer-enforcer.ts
└── __tests__/

packages/agent/src/intents/
├── intent-router.ts
├── keyword-classifier.ts      # Phase 3 baseline
├── intent-handlers/
│   ├── book-new.entry.ts
│   ├── reschedule.entry.ts
│   ├── cancel.entry.ts
│   ├── prepare.entry.ts
│   └── availability.entry.ts
└── __tests__/
```

## PII Detector

```typescript
const PII_PATTERNS: RegExp[] = [
  /\b\d{10}\b/,                              // phone (IN)
  /\b[\w.-]+@[\w.-]+\.\w{2,}\b/,            // email
  /\b(?:account|folio|pan)\s*(?:no|number)?\s*[:#]?\s*\w+/i,
  /\b[A-Z]{5}\d{4}[A-Z]\b/,                 // PAN
];

export class PiiDetector {
  detect(text: string): PiiDetectionResult {
    for (const pattern of PII_PATTERNS) {
      if (pattern.test(text)) {
        return { detected: true, type: "pii", pattern: pattern.source };
      }
    }
    return { detected: false };
  }
}
```

## Advice Detector

```typescript
const ADVICE_KEYWORDS = [
  "should i invest", "which fund", "buy or sell",
  "recommend", "best stock", "guaranteed returns",
];

export class AdviceDetector {
  detect(text: string): boolean {
    const lower = text.toLowerCase();
    return ADVICE_KEYWORDS.some((kw) => lower.includes(kw));
  }
}
```

## Compliance Guard Pipeline

```typescript
export class ComplianceGuard {
  constructor(
    private pii: PiiDetector,
    private advice: AdviceDetector,
    private disclaimer: DisclaimerEnforcer,
  ) {}

  checkUserInput(text: string, session: CallSession): GuardResult {
    if (this.pii.detect(text).detected) {
      return {
        allowed: false,
        response: "For your security, please do not share personal details on this call. You can provide contact information securely using the link I'll share after booking.",
      };
    }
    if (this.advice.detect(text)) {
      return {
        allowed: false,
        response: "I cannot provide investment advice. I can share educational resources or help you book an advisor consultation.",
        offerEducationalLinks: true,
      };
    }
    return { allowed: true };
  }

  checkAgentOutput(text: string): GuardResult {
    if (this.pii.detect(text).detected) {
      return { allowed: false, response: "[BLOCKED: PII in agent output]" };
    }
    return { allowed: true };
  }

  enforceDisclaimerGate(session: CallSession): boolean {
    return this.disclaimer.canProceed(session);
  }
}
```

## Intent Router

```typescript
const INTENT_PATTERNS: Record<Intent, RegExp[]> = {
  [Intent.BOOK_NEW]: [/book|schedule|appointment|new booking/i],
  [Intent.RESCHEDULE]: [/reschedule|change.*slot|move.*appointment/i],
  [Intent.CANCEL]: [/cancel|cancel booking/i],
  [Intent.WHAT_TO_PREPARE]: [/what.*(bring|prepare|need|documents)/i],
  [Intent.CHECK_AVAILABILITY]: [/when.*available|availability|open slots|hours/i],
  [Intent.UNKNOWN]: [],
};

export class IntentRouter {
  classify(input: string, session: CallSession): IntentClassification {
    // During active book flow, prefer staying in current intent unless explicit switch
    if (session.activeIntent && session.state !== ConversationState.GREET) {
      const switchIntent = this.detectExplicitSwitch(input);
      if (!switchIntent) {
        return { intent: session.activeIntent, confidence: 1, entities: {} };
      }
    }

    let best: Intent = Intent.UNKNOWN;
    let bestScore = 0;
    for (const [intent, patterns] of Object.entries(INTENT_PATTERNS)) {
      const matches = patterns.filter((p) => p.test(input)).length;
      if (matches > bestScore) {
        bestScore = matches;
        best = intent as Intent;
      }
    }
    return { intent: best, confidence: bestScore > 0 ? 0.8 : 0.2, entities: {} };
  }
}
```

## Dialogue Manager Update

```typescript
async processTurn(sessionId: string, userText: string): Promise<TurnResult> {
  const session = this.sessionManager.get(sessionId)!;

  // 1. Compliance on input
  const inputGuard = this.compliance.checkUserInput(userText, session);
  if (!inputGuard.allowed) {
    return { session, response: { text: inputGuard.response! } };
  }

  // 2. Intent routing (only at entry or explicit switch)
  if (session.state === ConversationState.GREET || this.isIntentSwitchPoint(session)) {
    const classification = this.intentRouter.classify(userText, session);
    session.activeIntent = classification.intent;
    session.state = this.intentEntryState(classification.intent);
  }

  // 3. FSM processing ...
  // 4. Compliance on output
  const outputGuard = this.compliance.checkAgentOutput(response.text);
  if (!outputGuard.allowed) { /* sanitize or replace */ }
}
```

## Phase 3 Exit Criteria

- [ ] Phone/email/account patterns blocked with redirect message
- [ ] Investment advice requests get refusal + educational link offer
- [ ] All 5 intents reachable from GREET via keyword inputs
- [ ] Disclaimer gate prevents TOPIC without ack
- [ ] Unit tests: 100% pattern coverage for PII regexes

---

# Phase 4 — LLM Integration (NLU + Phrasing)

## Goal

Replace keyword parsing with LLM-assisted entity extraction and natural response phrasing while keeping FSM transitions deterministic.

## Module Layout

```
packages/agent/src/llm/
├── llm-client.interface.ts
├── openai-llm.client.ts          # gpt-4o-mini + structured outputs
├── mock-llm.client.ts            # CI only — no API key
├── structured-output.ts
└── prompt-templates/

packages/agent/src/llm/prompt-templates/
├── system.md
├── extract-topic.md
├── extract-time-pref.md
├── extract-slot-choice.md
└── phrasing.md
```

## LLM Client Interface

```typescript
export interface LlmClient {
  extractTopic(input: string, session: CallSession): Promise<TopicExtraction>;
  extractTimePreference(input: string): Promise<TimePreferenceExtraction>;
  extractSlotChoice(input: string, offeredSlots: Slot[]): Promise<SlotChoiceExtraction>;
  extractBookingCode(input: string): Promise<{ code: string | null }>;
  phraseResponse(template: ResponseTemplate, context: Record<string, unknown>): Promise<string>;
}

export interface TopicExtraction {
  topic: ConsultationTopic | null;
  confidence: number;
  needsClarification: boolean;
}

export interface TimePreferenceExtraction {
  date: string | null;
  window: string | null;
  confidence: number;
}

export interface SlotChoiceExtraction {
  choice: 1 | 2 | "neither" | null;
  confidence: number;
}
```

## Structured Output Schema (Zod → JSON Schema for tool call)

```typescript
const TopicSchema = z.object({
  topic: z.enum([
    "KYC_ONBOARDING", "SIP_MANDATES", "STATEMENTS_TAX",
    "WITHDRAWALS_TIMELINES", "ACCOUNT_CHANGES_NOMINEE",
  ]).nullable(),
  confidence: z.number().min(0).max(1),
  needsClarification: z.boolean(),
});
```

## Hybrid Handler Pattern

```typescript
// topic.handler.ts — LLM extracts, FSM decides
async parseInput(input: string, session: CallSession): Promise<ParseResult> {
  const extraction = await this.llm.extractTopic(input, session);

  if (extraction.needsClarification || !extraction.topic) {
    return { action: TransitionAction.STAY };
  }
  if (extraction.confidence < 0.6) {
    return { action: TransitionAction.STAY };
  }
  return {
    action: TransitionAction.ADVANCE,
    patch: { topic: extraction.topic },
  };
}

async buildPrompt(session: CallSession): Promise<AgentResponse> {
  const template = RESPONSES.topicList();
  const text = await this.llm.phraseResponse("topic_prompt", { template });
  return { text };
}
```

## System Prompt Constraints (`system.md`)

```
You are a pre-booking voice assistant for advisor consultations.
- Never ask for phone, email, or account numbers.
- Never provide investment advice.
- All times are IST (Indian Standard Time).
- Keep responses concise for voice (2–3 sentences max).
- Do not invent slot times; use only provided slot data.
```

## OpenAI LLM Client (`openai-llm.client.ts`)

Uses **`gpt-4o-mini`** via `openai.chat.completions.create` with **Structured Outputs** (`response_format: { type: "json_schema", ... }`).

```typescript
import OpenAI from "openai";

export class OpenAiLlmClient implements LlmClient {
  private client: OpenAI;

  constructor(apiKey: string, private model = "gpt-4o-mini") {
    this.client = new OpenAI({ apiKey });
  }

  async extractTopic(input: string, session: CallSession): Promise<TopicExtraction> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Extract topic from: "${input}"` },
      ],
      response_format: { type: "json_schema", json_schema: TOPIC_JSON_SCHEMA },
    });
    return JSON.parse(response.choices[0].message.content!) as TopicExtraction;
  }
  // extractTimePreference, extractSlotChoice, phraseResponse — same pattern
}
```

**Cost note:** ~500 tokens per extraction call → roughly **$0.0001 per turn**. Full demo build ≈ **$1–2** for LLM only.

## Phase 4 Exit Criteria

- [ ] Topic extracted from free-form speech ("I need help with tax statements")
- [ ] Slot choice understood from "the first one", "Tuesday morning option"
- [ ] `OpenAiLlmClient` works with key from `.env` (see `docs/openai-setup-guide.md`)
- [ ] Mock LLM client enables CI without API keys (`USE_MOCK_OPENAI=true`)
- [ ] FSM still controls transitions; LLM cannot skip disclaimer
- [ ] Agent output passes compliance guard post-filter

---

# Phase 5 — MCP Servers & Adapters

## Goal

Implement three MCP servers and thin adapters consumed by the domain layer.

## Module Layout

```
packages/mcp-servers/
├── calendar/src/index.ts
├── notes/src/index.ts
└── email/src/index.ts

packages/mcp/
├── client/mcp-hub.ts
├── calendar-adapter/calendar.adapter.ts
├── notes-adapter/notes.adapter.ts
└── email-adapter/email.adapter.ts
```

## MCP Tool Definitions

### Calendar Server Tools

```typescript
// calendar MCP tools
server.tool("create_hold", {
  title: z.string(),
  slotId: z.string(),
  bookingCode: z.string(),
  status: z.enum(["tentative", "waitlist"]),
}, async ({ title, slotId, bookingCode, status }) => {
  const result = calendarService.holdSlot(slotId, title);
  return { content: [{ type: "text", text: JSON.stringify(result) }] };
});

server.tool("update_hold", { eventId: z.string(), newSlotId: z.string() }, ...);
server.tool("release_hold", { eventId: z.string() }, ...);
server.tool("get_available_slots", { date: z.string().optional(), window: z.string().optional(), limit: z.number().default(2) }, ...);
server.tool("get_availability_windows", {}, ...);
```

### Notes Server Tools

```typescript
server.tool("append_pre_booking", {
  documentName: z.literal("Advisor Pre-Bookings"),
  date: z.string(),
  topic: z.string(),
  slot: z.string(),
  code: z.string(),
  status: z.enum(["tentative", "waitlist", "cancelled", "rescheduled"]),
}, async (entry) => {
  const line = formatEntry(entry);
  await docStore.append("Advisor Pre-Bookings", line);
  return { content: [{ type: "text", text: "ok" }] };
});

server.tool("update_pre_booking", { code: z.string(), patch: z.record(z.unknown()) }, ...);
```

### Email Server Tools

```typescript
server.tool("create_draft", {
  to: z.string().email(),
  subject: z.string(),
  body: z.string(),
  bookingCode: z.string(),
  draftType: z.enum(["new_booking", "reschedule", "cancel", "waitlist"]),
}, async (input) => {
  const draftId = draftStore.create({ ...input, status: "pending_approval" });
  return { content: [{ type: "text", text: JSON.stringify({ draftId }) }] };
});

// NO send tool exposed
```

## MCP Hub

```typescript
export class McpHub {
  private clients: Map<string, McpClientConnection> = new Map();

  async connect(config: AppConfig["mcp"]): Promise<void> {
    this.clients.set("calendar", await this.spawn(config.calendarServerCommand));
    this.clients.set("notes", await this.spawn(config.notesServerCommand));
    this.clients.set("email", await this.spawn(config.emailServerCommand));
  }

  async callTool<T>(
    server: "calendar" | "notes" | "email",
    tool: string,
    args: Record<string, unknown>,
  ): Promise<T> {
    const client = this.clients.get(server)!;
    const result = await client.callTool({ name: tool, arguments: args });
    return JSON.parse(result.content[0].text) as T;
  }
}
```

## Calendar Adapter

```typescript
export class CalendarMcpAdapter implements CalendarAdapter {
  constructor(private hub: McpHub, private topicLabels: typeof TOPIC_LABELS) {}

  async createTentativeHold(input: CreateHoldInput): Promise<{ eventId: string }> {
    const title = `Advisor Q&A — ${this.topicLabels[input.topic]} — ${input.bookingCode}`;
    return this.hub.callTool("calendar", "create_hold", {
      title,
      slotId: input.slot.id,
      bookingCode: input.bookingCode,
      status: "tentative",
    });
  }
}
```

## Notes Doc Store (file-backed for milestone)

```
data/advisor-pre-bookings.log   # append-only
```

Format per line (JSON):

```json
{"date":"2026-07-01","topic":"STATEMENTS_TAX","slot":"Tuesday, 1 July 2026, 10:00 AM IST","code":"NL-A742","status":"tentative","ts":"2026-06-29T10:00:00Z"}
```

## Email Draft Store

```
data/email-drafts/
  draft_<uuid>.json
```

```json
{
  "draftId": "draft_abc123",
  "to": "advisor@example.com",
  "subject": "New Pre-Booking: NL-A742 — Statements / Tax Docs",
  "body": "...",
  "status": "pending_approval",
  "bookingCode": "NL-A742"
}
```

## Phase 5 Exit Criteria

- [ ] Each MCP server starts via stdio and registers tools
- [ ] `create_hold` + `append_pre_booking` + `create_draft` succeed in integration test
- [ ] Email server has no `send` tool in manifest
- [ ] Adapters map domain types ↔ MCP args correctly

---

# Phase 6 — Booking Orchestration Pipeline

## Goal

Wire confirm step to real booking code generation, MCP trilogy, secure link, and handoff.

## Module Layout

```
packages/domain/src/booking/
├── booking-code.generator.ts
├── booking.repository.ts
├── booking.service.ts
└── orchestrator.ts

packages/domain/src/secure-link/
└── secure-link.service.ts
```

## Booking Code Generator

```typescript
const SAFE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no O,0,I,1

export class BookingCodeGenerator {
  constructor(
    private prefix: string,
    private repo: BookingRepository,
  ) {}

  generate(): string {
    for (let attempt = 0; attempt < 10; attempt++) {
      const suffix = Array.from({ length: 4 }, () =>
        SAFE_CHARS[Math.floor(Math.random() * SAFE_CHARS.length)]
      ).join("");
      const code = `${this.prefix}-${suffix.charAt(0)}${suffix.slice(1)}`;
      if (!this.repo.existsByCode(code)) return code;
    }
    throw new BookingCodeExhaustedError();
  }
}
```

## Secure Link Service

```typescript
export class SecureLinkService {
  constructor(private baseUrl: string, private ttlHours: number) {}

  create(bookingCode: string): { token: string; url: string } {
    const token = createHmac("sha256", process.env.LINK_SECRET!)
      .update(`${bookingCode}:${Date.now()}`)
      .digest("hex")
      .slice(0, 32);
    const url = `${this.baseUrl}/${token}?code=${bookingCode}`;
    return { token, url };
  }
}
```

## Booking Orchestrator

```typescript
export class BookingOrchestrator {
  async executeConfirm(session: CallSession): Promise<BookingResult> {
    const code = this.codeGenerator.generate();
    const title = `Advisor Q&A — ${TOPIC_LABELS[session.topic!]} — ${code}`;

    // Step 1 & 2: calendar + notes (required before handoff)
    const { eventId } = await this.calendar.createTentativeHold({
      topic: session.topic!,
      slot: session.selectedSlot!,
      bookingCode: code,
    });

    await this.notes.appendPreBooking({
      date: new Date().toISOString().slice(0, 10),
      topic: session.topic!,
      slot: session.selectedSlot!.label,
      code,
      status: "tentative",
    });

    // Step 3: email (best-effort)
    let draftId: string | null = null;
    try {
      ({ draftId } = await this.email.createAdvisorDraft({
        bookingCode: code,
        topic: session.topic!,
        slot: session.selectedSlot!.label,
        type: "new_booking",
      }));
    } catch (err) {
      this.logger.warn("email_draft_failed", { code, err });
    }

    // Step 4: secure link
    const { token, url } = this.secureLink.create(code);

    const record: BookingRecord = {
      bookingCode: code,
      sessionId: session.sessionId,
      topic: session.topic!,
      slot: session.selectedSlot,
      timePreference: session.timePreference,
      status: BookingStatus.TENTATIVE,
      calendarEventId: eventId,
      secureLinkToken: token,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.repo.save(record);

    return { bookingCode: code, secureLinkUrl: url, eventId, draftId };
  }
}
```

## Waitlist Orchestrator

```typescript
async executeWaitlist(session: CallSession): Promise<WaitlistResult> {
  const code = this.codeGenerator.generate();
  const { eventId } = await this.calendar.createWaitlistHold({
    preference: session.timePreference!,
    bookingCode: code,
  });
  await this.notes.appendPreBooking({
    date: new Date().toISOString().slice(0, 10),
    topic: session.topic!,
    slot: "waitlist",
    code,
    status: "waitlist",
  });
  await this.email.createAdvisorDraft({ bookingCode: code, type: "waitlist", ... });
  const { url } = this.secureLink.create(code);
  return { bookingCode: code, secureLinkUrl: url, eventId };
}
```

## ORCHESTRATE Handler (final)

```typescript
if (nextState === ConversationState.ORCHESTRATE) {
  const result = await this.orchestrator.executeConfirm(session);
  session.bookingCode = result.bookingCode;
  session.secureLinkUrl = result.secureLinkUrl;
  session.calendarEventId = result.eventId;
  session.state = ConversationState.HANDOFF;
}
```

## Handoff Response with Speech Formatting

```typescript
buildHandoff(session: CallSession): AgentResponse {
  const spokenCode = this.istFormatter.formatForSpeech(session.bookingCode!);
  return {
    text: `Your tentative booking is confirmed.
      Your booking code is: ${spokenCode}.
      Please visit ${session.secureLinkUrl} to securely complete your contact details after this call.
      Remember, all times are in IST.`,
  };
}
```

## Phase 6 Exit Criteria

- [ ] Confirm creates calendar hold with correct title format
- [ ] Notes log line appended to `Advisor Pre-Bookings`
- [ ] Email draft created with `pending_approval` status
- [ ] Booking code not spoken until calendar + notes succeed
- [ ] Email failure does not block handoff
- [ ] Integration test validates full pipeline end-to-end

---

# Phase 7 — Secondary Intents & Waitlist E2E

## Goal

Implement reschedule, cancel, what-to-prepare, check-availability flows and complete waitlist handoff.

## Reschedule FSM Handlers

```
packages/agent/src/states/reschedule/
├── identify.handler.ts      # extract booking code via LLM/regex
├── fetch.handler.ts         # booking.repo.findByCode
├── (reuse offer-slots, confirm)
└── update.handler.ts        # orchestrator.reschedule()
```

```typescript
// orchestrator.reschedule
async reschedule(code: string, newSlot: Slot): Promise<void> {
  const booking = this.repo.findByCode(code);
  await this.calendar.updateHold(booking.calendarEventId!, newSlot.id);
  await this.notes.updatePreBooking(code, { slot: newSlot.label, status: "rescheduled" });
  await this.email.createAdvisorDraft({ bookingCode: code, type: "reschedule", ... });
  this.repo.update(code, { slot: newSlot, status: BookingStatus.RESCHEDULED });
}
```

## Cancel FSM

```typescript
async cancel(code: string): Promise<void> {
  const booking = this.repo.findByCode(code);
  if (booking.calendarEventId) {
    await this.calendar.releaseHold(booking.calendarEventId);
  }
  await this.notes.updatePreBooking(code, { status: "cancelled" });
  await this.email.createAdvisorDraft({ bookingCode: code, type: "cancel", ... });
  this.repo.update(code, { status: BookingStatus.CANCELLED });
}
```

## What to Prepare

```typescript
// preparation-content.service.ts
const PREP_CONTENT: Record<ConsultationTopic, string[]> = {
  [ConsultationTopic.KYC_ONBOARDING]: [
    "Government-issued photo ID",
    "Address proof",
    "Cancelled cheque or bank statement",
  ],
  [ConsultationTopic.STATEMENTS_TAX]: [
    "Annual statements",
    "Capital gains summary if available",
    "Previous tax year records",
  ],
  // ...
};

getForTopic(topic: ConsultationTopic): PreparationGuide {
  return {
    topic,
    items: PREP_CONTENT[topic],
    educationalLinks: EDUCATIONAL_LINKS[topic],
  };
}
```

## Check Availability

```typescript
// availability.entry.ts
async buildPrompt(session: CallSession): AgentResponse {
  const windows = this.calendar.getAvailabilityWindows();
  const text = windows.map((w) => w.label).join(". ");
  return {
    text: `Advisor availability windows in IST: ${text}. Would you like to book an appointment?`,
  };
}
```

## Booking Code Regex (for reschedule/cancel identify)

```typescript
const BOOKING_CODE_PATTERN = /\b([A-Z]{2}-[A-HJ-NP-Z2-9]{4})\b/;
```

## Phase 7 Exit Criteria

- [ ] Reschedule updates calendar hold and notes
- [ ] Cancel releases hold and marks booking cancelled
- [ ] What-to-prepare returns topic-specific list without PII
- [ ] Check-availability returns IST windows
- [ ] Waitlist E2E: empty calendar → waitlist hold → draft → handoff message
- [ ] Intent switch mid-flow handled safely

---

# Phase 8 — Voice I/O, Observability & Demo

## Goal

Connect STT/TTS adapters, add structured logging/metrics, ship demo app and E2E tests.

## Module Layout

```
packages/client/
├── stt/
│   ├── stt-adapter.interface.ts
│   ├── openai-stt.adapter.ts     # gpt-4o-mini-transcribe
│   └── mock-stt.adapter.ts       # text passthrough for CI
├── tts/
│   ├── tts-adapter.interface.ts
│   ├── openai-tts.adapter.ts     # tts-1 + voice nova
│   └── mock-tts.adapter.ts       # console.log for CI
└── voice-session.controller.ts

apps/demo/
├── src/server.ts                 # HTTP/WebSocket endpoint
└── public/index.html             # browser mic demo (optional)

packages/observability/
├── logger.ts
└── metrics.ts
```

## OpenAI STT Adapter (`openai-stt.adapter.ts`)

Records browser mic audio (WebM/WAV), sends to **`POST /v1/audio/transcriptions`**.

```typescript
import OpenAI from "openai";
import { toFile } from "openai/uploads";

export class OpenAiSttAdapter implements SttAdapter {
  constructor(private client: OpenAI, private model = "gpt-4o-mini-transcribe") {}

  async transcribe(audioBlob: Blob): Promise<string> {
    const file = await toFile(audioBlob, "turn.webm", { type: "audio/webm" });
    const result = await this.client.audio.transcriptions.create({
      model: this.model,
      file,
      language: "en",
    });
    return result.text;
  }
}
```

**Cost note:** ~$0.003/min → **~$0.015 per 5-min demo run**.

## OpenAI TTS Adapter (`openai-tts.adapter.ts`)

Sends agent text to **`POST /v1/audio/speech`**, returns MP3 for browser playback.

```typescript
export class OpenAiTtsAdapter implements TtsAdapter {
  constructor(
    private client: OpenAI,
    private model = "tts-1",
    private voice: "nova" | "shimmer" | "alloy" = "nova",
  ) {}

  async synthesize(text: string): Promise<ArrayBuffer> {
    // Format booking codes for clear speech before calling API
    const spoken = formatForSpeech(text);
    const response = await this.client.audio.speech.create({
      model: this.model,
      voice: this.voice,
      input: spoken,
    });
    return response.arrayBuffer();
  }
}
```

**Cost note:** ~$0.015/min of speech → **~$0.05–0.08 per demo run**.

## Voice Session Controller

```typescript
export class VoiceSessionController {
  async handleAudioStream(stream: AudioStream): Promise<void> {
    const session = this.dialogueManager.startSession();
    await this.tts.speak(session.response.text);

    for await (const transcript of this.stt.transcribe(stream)) {
      if (!transcript.isFinal) continue;
      const { response } = await this.dialogueManager.processTurn(
        session.sessionId,
        transcript.text,
      );
      await this.tts.speak(response.text);
      if (session.state === ConversationState.HANDOFF) break;
    }
  }
}
```

## HTTP API (demo)

```
POST /sessions              → { sessionId, greeting }
POST /sessions/:id/turns    → { userText } → { agentText, state }
GET  /sessions/:id          → session snapshot (no PII)
GET  /health                → { status: "ok", mcp: {...} }
```

## Structured Logging

```typescript
logger.info("turn_processed", {
  sessionId,
  state: session.state,
  intent: session.activeIntent,
  turnCount: session.turnCount,
  // NEVER: userText if contains PII flagged
});

logger.info("booking_confirmed", {
  sessionId,
  bookingCode,
  eventId,
  draftId,
});
```

## Metrics

| Metric | Type | Labels |
|--------|------|--------|
| `voice_turns_total` | counter | intent, state |
| `bookings_confirmed_total` | counter | topic |
| `waitlist_total` | counter | — |
| `mcp_call_duration_ms` | histogram | server, tool |
| `compliance_blocks_total` | counter | type: pii, advice |

## E2E Test Scenarios

```
e2e/book-new-happy-path.test.ts
e2e/book-new-waitlist.test.ts
e2e/pii-blocked.test.ts
e2e/advice-refusal.test.ts
e2e/reschedule.test.ts
e2e/cancel.test.ts
e2e/prepare-content.test.ts
e2e/check-availability.test.ts
```

### Happy Path Script

```
1. startSession → expect DISCLAIMER
2. "yes I understand" → TOPIC
3. "tax documents" → TIME_PREF (topic=STATEMENTS_TAX)
4. "next Tuesday morning" → OFFER_SLOTS (2 slots)
5. "option 1" → CONFIRM
6. "yes" → HANDOFF with code matching /NL-[A-Z0-9]{4}/
7. assert calendar hold, notes line, email draft exist
```

## Phase 8 Exit Criteria

- [ ] Demo API runs full book flow via HTTP
- [ ] Browser mic → OpenAI STT → agent → OpenAI TTS → speaker works end-to-end
- [ ] STT/TTS swappable (OpenAI for demo, mock for CI via `USE_MOCK_OPENAI=true`)
- [ ] E2E suite passes in CI with mock LLM + mock STT/TTS (no API spend)
- [ ] Logs contain sessionId + bookingCode, never raw PII
- [ ] OpenAI setup documented in `docs/openai-setup-guide.md`

---

# Cross-Phase Dependency Graph

```mermaid
flowchart TD
    P0[Phase 0: Types & Config]
    P1[Phase 1: Session & FSM]
    P2[Phase 2: Mock Calendar]
    P3[Phase 3: Compliance & Intents]
    P4[Phase 4: LLM]
    P5[Phase 5: MCP]
    P6[Phase 6: Orchestration]
    P7[Phase 7: Secondary Intents]
    P8[Phase 8: Voice & E2E]

    P0 --> P1
    P0 --> P5
    P1 --> P2
    P1 --> P3
    P2 --> P6
    P3 --> P7
    P1 --> P4
    P3 --> P4
    P5 --> P6
    P4 --> P8
    P6 --> P7
    P6 --> P8
    P7 --> P8
```

---

# Testing Matrix by Phase

| Phase | Unit | Integration | E2E |
|-------|------|-------------|-----|
| 0 | enum/type smoke | — | — |
| 1 | transition table | CLI manual | — |
| 2 | ranker, IST format | calendar hold | — |
| 3 | PII/advice regex | intent routing | — |
| 4 | extraction parsers | mock LLM flow | — |
| 5 | adapter mapping | MCP tool calls | — |
| 6 | code generator | full pipeline | — |
| 7 | prep content | reschedule/cancel | waitlist |
| 8 | — | HTTP API | full suite |

---

# Environment Variables

```bash
# .env.example — see docs/openai-setup-guide.md for how to obtain each value

NODE_ENV=development
LOG_LEVEL=debug
TIMEZONE=Asia/Kolkata
BOOKING_CODE_PREFIX=NL
SECURE_LINK_BASE_URL=https://portal.example.com/complete
SECURE_LINK_TTL_HOURS=72
LINK_SECRET=change-me-in-production
MOCK_CALENDAR_FIXTURE=./fixtures/default-slots.json
MOCK_CALENDAR_EMPTY_MODE=false
ADVISOR_EMAIL=advisor@example.com

# OpenAI (all-in-one) — https://platform.openai.com/api-keys
OPENAI_API_KEY=
OPENAI_LLM_MODEL=gpt-4o-mini
OPENAI_STT_MODEL=gpt-4o-mini-transcribe
OPENAI_TTS_MODEL=tts-1
OPENAI_TTS_VOICE=nova

# true = mock adapters in tests/CI; false = real OpenAI for local voice demo
USE_MOCK_OPENAI=true

MCP_CALENDAR_COMMAND=node,packages/mcp-servers/calendar/dist/index.js
MCP_NOTES_COMMAND=node,packages/mcp-servers/notes/dist/index.js
MCP_EMAIL_COMMAND=node,packages/mcp-servers/email/dist/index.js
```

---

# Related Documents

- `docs/openai-setup-guide.md` — **start here** for API key, billing, model selection
- `docs/google-setup-guide.md` — Google Cloud OAuth, Calendar, Docs, Gmail drafts (Phase 5+)
- `docs/architecture.md` — high-level system design
- `docs/context.md` — requirements and constraints
- `docs/ProblemStatement.txt` — milestone brief
