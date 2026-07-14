# Voice Agent: Advisor Appointment Scheduler — Architecture

This document defines the system architecture for the Advisor Appointment Scheduler voice agent, derived from `docs/context.md` and `docs/ProblemStatement.txt`.

---

## Technology Stack (MVP)

| Layer | Technology | Notes |
|-------|------------|-------|
| **Runtime** | TypeScript / Node.js 20+ | Monorepo |
| **LLM** | OpenAI `gpt-4o-mini` | NLU + phrasing; FSM owns flow |
| **STT** | OpenAI `gpt-4o-mini-transcribe` | Browser mic → text |
| **TTS** | OpenAI `tts-1` (voice: `nova`) | Agent speech output |
| **Orchestration** | MCP (`@modelcontextprotocol/sdk`) | Calendar, notes, email draft |
| **Calendar** | Mock (JSON fixture) | IST slots; no Google Calendar |
| **Voice transport** | Browser WebRTC / MediaRecorder | No telephony for MVP |
| **Est. API cost** | ~$5–15 total | Portfolio demo only |

**Setup:** See `docs/openai-setup-guide.md` for account, billing, API key, and model selection.

---

## 1. Architecture Goals


| Goal                         | How the architecture supports it                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| **Compliant pre-booking**    | PII boundary enforced at the voice layer; secure link portal owns contact data       |
| **Safe intent handling**     | Explicit intent router + state machine; compliance guardrails before LLM output      |
| **Real-world orchestration** | MCP tool layer for calendar, notes, and email with transactional booking pipeline    |
| **Practical voice UX**       | Turn-based dialogue manager with structured slot/topic prompts; IST-aware scheduling |
| **Testability**              | Mock calendar, deterministic booking codes, isolated MCP adapters                    |


---



## 2. High-Level System View

```mermaid
flowchart TB
    subgraph Client["Client Layer"]
        Browser[Browser Mic / Speaker]
        STT[OpenAI STT\ngpt-4o-mini-transcribe]
        TTS[OpenAI TTS\ntts-1]
    end

    subgraph Agent["Voice Agent Core"]
        Session[Session Manager]
        DM[Dialogue Manager]
        IR[Intent Router]
        SM[State Machine]
        CG[Compliance Guard]
        LLM[OpenAI LLM\ngpt-4o-mini]
    end

    subgraph Domain["Domain Services"]
        BS[Booking Service]
        CS[Calendar Service]
        WL[Waitlist Service]
        BC[Booking Code Generator]
        SL[Secure Link Service]
        Prep[Preparation Content Service]
    end

    subgraph MCP["MCP Integration Layer"]
        MCPCal[Calendar MCP Server]
        MCPNotes[Notes / Doc MCP Server]
        MCPEmail[Email MCP Server]
    end

    subgraph External["External / Mock"]
        MockCal[(Mock Calendar)]
        DocStore[(Advisor Pre-Bookings Doc)]
        MailDraft[(Email Draft Queue)]
        Portal[Secure Link Portal]
    end

    Browser --> STT --> Session
    Session --> DM
    DM --> IR --> SM
    SM --> CG --> LLM
    LLM --> DM
    DM --> TTS --> Browser

    SM --> BS
    BS --> BC
    BS --> CS
    BS --> WL
    BS --> SL
    BS --> MCP

    CS --> MCPCal --> MockCal
    BS --> MCPNotes --> DocStore
    BS --> MCPEmail --> MailDraft
    SL --> Portal

    IR --> Prep
```



---



## 3. Layered Architecture



### 3.1 Client Layer (Voice I/O)

Handles real-time audio and transcription. The agent core receives **text turns** and returns **text responses** for synthesis.


| Component | Technology | Responsibility |
| --------- | ---------- | -------------- |
| **Browser audio** | WebRTC / MediaRecorder | Mic capture and speaker playback (MVP demo) |
| **STT** | OpenAI `gpt-4o-mini-transcribe` | Audio → text per turn |
| **TTS** | OpenAI `tts-1` | Text → speech; booking codes spoken clearly |


**Design note:** Keep the voice pipeline thin. All business logic lives in the agent core, not in the client.

---



### 3.2 Voice Agent Core

The brain of the system. Orchestrates conversation, enforces flow, and delegates side effects to domain services.

```mermaid
flowchart LR
    Turn[User Turn] --> Session
    Session --> DM[Dialogue Manager]
    DM --> IR[Intent Router]
    IR --> SM[State Machine]
    SM --> CG[Compliance Guard]
    CG --> LLM[LLM]
    LLM --> CG
    CG --> DM
    DM --> Response[Agent Response]
```




| Component               | Responsibility                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| **Session Manager**     | Per-call context: session ID, current state, partial entities, disclaimer flag, timezone (IST) |
| **Dialogue Manager**    | Turn loop: ingest transcript → route → generate response → emit TTS text                       |
| **Intent Router**       | Classify utterance into one of 5 intents (+ fallback / clarify)                                |
| **State Machine**       | Deterministic flow control per intent (see §5)                                                 |
| **Compliance Guard**    | Pre/post LLM filters: block PII prompts, investment advice, missing disclaimer                 |
| **LLM Reasoning Layer** | OpenAI `gpt-4o-mini` — NLU, clarification, phrasing (not flow control) |


**Split of responsibility:**

- **State machine** owns *what step comes next* and *when tools fire*.
- **LLM** owns *how to say it* and *entity extraction* (topic, date preference, slot choice).
- **Compliance guard** owns *what must never be said or collected*.

---



### 3.3 Domain Services

Pure business logic, independent of voice transport and MCP wire format.


| Service                         | Responsibility                                                            |
| ------------------------------- | ------------------------------------------------------------------------- |
| **Booking Service**             | Create, reschedule, cancel tentative bookings; coordinates MCP calls      |
| **Calendar Service**            | Query mock availability; create/update/release holds                      |
| **Waitlist Service**            | No-slot path: waitlist hold + notification draft                          |
| **Booking Code Generator**      | Unique, voice-friendly codes (e.g., `NL-A742`)                            |
| **Secure Link Service**         | Generate tokenized URL bound to booking code (no PII on call)             |
| **Preparation Content Service** | Topic-specific "what to prepare" content (static/educational)             |
| **Compliance Service**          | Disclaimer templates, advice refusal scripts, educational link catalog    |
| **Booking Repository**          | In-memory or lightweight store for session-scoped and code-keyed bookings |


---



### 3.4 MCP Integration Layer

Abstracts external tool calls behind stable interfaces. The booking service invokes MCP adapters; adapters translate to MCP protocol.

```mermaid
flowchart LR
    BS[Booking Service] --> Orch[Orchestrator]
    Orch --> CalAdapter[Calendar Adapter]
    Orch --> NotesAdapter[Notes Adapter]
    Orch --> EmailAdapter[Email Adapter]

    CalAdapter --> MCPCal[MCP Calendar Server]
    NotesAdapter --> MCPNotes[MCP Notes Server]
    EmailAdapter --> MCPEmail[MCP Email Server]
```




| MCP Server      | Operations                                                           | Payload                                                              |
| --------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Calendar**    | `create_hold`, `update_hold`, `release_hold`, `create_waitlist_hold` | Title: `Advisor Q&A — {Topic} — {Code}`; slot; status: tentative     |
| **Notes / Doc** | `append_entry`, `update_entry`                                       | Doc: `Advisor Pre-Bookings`; fields: date, topic, slot, code, status |
| **Email**       | `create_draft`                                                       | Advisor recipient; booking details; **draft only** (approval-gated)  |


**Orchestration pattern (book confirm):**

```
1. Generate booking code
2. Calendar MCP  → create tentative hold
3. Notes MCP     → append pre-booking row
4. Email MCP     → create advisor draft
5. Secure link   → bind URL to code
6. Return handoff payload to dialogue manager
```

On partial failure: retry idempotent steps; do not read code aloud until calendar + notes succeed (email draft can be best-effort with logged retry).

---



### 3.5 External Systems


| System                       | Role                                  | Milestone scope                   |
| ---------------------------- | ------------------------------------- | --------------------------------- |
| **Mock Calendar**            | Returns IST slots; simulates no-match | Mock only                         |
| **Advisor Pre-Bookings Doc** | Audit log of all pre-bookings         | Via Notes MCP                     |
| **Email Draft Queue**        | Holds drafts for human approval       | Via Email MCP                     |
| **Secure Link Portal**       | PII capture post-call                 | Stub URL acceptable for milestone |


---



## 4. Intent Architecture

Five first-class intents, each with its own state machine entry point.

```mermaid
flowchart TD
    Utterance[Caller Utterance] --> IR{Intent Router}
    IR -->|book_new| Book[Book New FSM]
    IR -->|reschedule| Resched[Reschedule FSM]
    IR -->|cancel| Cancel[Cancel FSM]
    IR -->|what_to_prepare| Prep[Prepare FSM]
    IR -->|check_availability| Avail[Availability FSM]
    IR -->|unknown / ambiguous| Clarify[Clarify / Reprompt]
```




| Intent                 | Entry condition                          | Terminal action                            |
| ---------------------- | ---------------------------------------- | ------------------------------------------ |
| **book_new**           | User wants new appointment               | MCP orchestration + code + secure URL      |
| **reschedule**         | User cites booking code or prior context | Update hold, notes, draft email            |
| **cancel**             | User wants to cancel                     | Release hold, update notes, optional draft |
| **what_to_prepare**    | User asks what to bring                  | Topic-aware static guidance; no PII        |
| **check_availability** | User asks open hours / windows           | Read mock calendar; no booking required    |


**Intent router inputs:** current state, last agent prompt, user transcript, session flags (e.g., disclaimer_ack).

**Fallback:** If confidence is low, ask a disambiguation question tied to the current state—not a open-ended LLM free reply.

---



## 5. Conversation State Machines



### 5.1 Book New (Primary Flow)

```mermaid
stateDiagram-v2
    [*] --> GREET
    GREET --> DISCLAIMER
    DISCLAIMER --> TOPIC: disclaimer acknowledged
    TOPIC --> TIME_PREF: topic confirmed
    TIME_PREF --> OFFER_SLOTS: preference captured
    OFFER_SLOTS --> CONFIRM: slot selected
    OFFER_SLOTS --> TIME_PREF: neither slot works
    OFFER_SLOTS --> WAITLIST: no matching slots
    CONFIRM --> ORCHESTRATE: user confirms
    ORCHESTRATE --> HANDOFF: MCP pipeline success
    HANDOFF --> [*]
    WAITLIST --> HANDOFF_WAITLIST: waitlist created
    HANDOFF_WAITLIST --> [*]
```




| State         | Agent behavior                                 | Valid transitions                      |
| ------------- | ---------------------------------------------- | -------------------------------------- |
| `GREET`       | Welcome; set pre-booking expectations          | → `DISCLAIMER`                         |
| `DISCLAIMER`  | "Informational, not investment advice"         | → `TOPIC` after ack                    |
| `TOPIC`       | Confirm one of 5 topics                        | → `TIME_PREF`                          |
| `TIME_PREF`   | Collect day/time window (IST)                  | → `OFFER_SLOTS`                        |
| `OFFER_SLOTS` | Present exactly 2 mock slots                   | → `CONFIRM` / `TIME_PREF` / `WAITLIST` |
| `CONFIRM`     | Repeat full date, time, topic in IST           | → `ORCHESTRATE` on yes                 |
| `ORCHESTRATE` | Booking code + MCP trilogy                     | → `HANDOFF`                            |
| `HANDOFF`     | Read code; give secure URL                     | terminal                               |
| `WAITLIST`    | Explain no match; create waitlist hold + draft | → `HANDOFF_WAITLIST`                   |




### 5.2 Reschedule FSM

```
IDENTIFY (booking code) → FETCH_BOOKING → TIME_PREF → OFFER_SLOTS → CONFIRM
  → UPDATE_CALENDAR → UPDATE_NOTES → DRAFT_EMAIL → HANDOFF
```



### 5.3 Cancel FSM

```
IDENTIFY → CONFIRM_CANCEL → RELEASE_HOLD → UPDATE_NOTES → [DRAFT_CANCEL_EMAIL] → CLOSED
```



### 5.4 What to Prepare FSM

```
DETECT_TOPIC (from context or ask) → LOOKUP_PREP_CONTENT → RESPOND → [OFFER_BOOKING?] → END or → book_new GREET
```



### 5.5 Check Availability FSM

```
QUERY_WINDOWS → PRESENT_IST_WINDOWS → END or → offer book_new
```

---



## 6. Data Model



### 6.1 Session Context (in-call, ephemeral)

```typescript
interface CallSession {
  sessionId: string;
  state: ConversationState;
  intent: Intent | null;
  disclaimerAcknowledged: boolean;
  topic: ConsultationTopic | null;
  timePreference: { date?: string; window?: string } | null;
  offeredSlots: Slot[];           // max 2
  selectedSlot: Slot | null;
  bookingCode: string | null;
  secureLinkUrl: string | null;
  timezone: "Asia/Kolkata";       // fixed IST
}
```



### 6.2 Booking Record (persisted via Notes MCP + local repo)

```typescript
interface BookingRecord {
  bookingCode: string;             // e.g. "NL-A742"
  topic: ConsultationTopic;
  slot: { start: ISO8601; end: ISO8601; label: string }; // IST display
  status: "tentative" | "waitlist" | "cancelled" | "rescheduled";
  calendarEventId: string | null;
  createdAt: ISO8601;
  updatedAt: ISO8601;
}
```



### 6.3 Consultation Topics (enum)

```
KYC_ONBOARDING | SIP_MANDATES | STATEMENTS_TAX | WITHDRAWALS_TIMELINES | ACCOUNT_CHANGES_NOMINEE
```



### 6.4 Booking Code Format

- Pattern: `{PREFIX}-{ALPHANUM}` (example: `NL-A742`)
- Voice-safe charset: avoid ambiguous O/0, I/1 if possible
- Uniqueness enforced by Booking Code Generator + repository check

---



## 7. Compliance Architecture

Compliance is **structural**, not prompt-only.

```mermaid
flowchart TD
    Input[User / LLM Output] --> PII[PII Detector]
    PII -->|detected| BlockPII[Block + Redirect to Secure Link]
    PII -->|clean| Advice[Investment Advice Detector]
    Advice -->|detected| Refuse[Refusal Script + Educational Links]
    Advice -->|clean| Disclaimer{Disclaimer Required?}
    Disclaimer -->|yes, not ack| ForceDisclaimer[Force Disclaimer State]
    Disclaimer -->|ok| Allow[Allow Response]
```




| Control                  | Implementation                                                                                   |
| ------------------------ | ------------------------------------------------------------------------------------------------ |
| **No PII on call**       | Input guard blocks phone/email/account patterns; LLM system prompt; never persist PII in session |
| **Disclaimer gate**      | State machine blocks `TOPIC` until `disclaimerAcknowledged`                                      |
| **No investment advice** | Intent + keyword guard; canned refusal; static educational links by topic                        |
| **IST enforcement**      | All slot formatting via Calendar Service with `Asia/Kolkata`; confirm step repeats full datetime |
| **Approval-gated email** | Email MCP exposes `create_draft` only—no `send` in agent permissions                             |


---



## 8. Booking Orchestration Pipelinemcp

Triggered on `CONFIRM → ORCHESTRATE` (book new) or equivalent reschedule confirm.

```mermaid
sequenceDiagram
    participant DM as Dialogue Manager
    participant BS as Booking Service
    participant BC as Code Generator
    participant CS as Calendar Service
    participant MCP as MCP Orchestrator
    participant SL as Secure Link Service

    DM->>BS: confirmBooking(session)
    BS->>BC: generateCode()
    BC-->>BS: NL-A742
    BS->>CS: createTentativeHold(topic, slot, code)
    CS->>MCP: calendar.create_hold
    MCP-->>CS: eventId
    BS->>MCP: notes.append(Advisor Pre-Bookings)
    MCP-->>BS: ok
    BS->>MCP: email.create_draft(advisor)
    MCP-->>BS: draftId
    BS->>SL: createSecureLink(code)
    SL-->>BS: https://.../complete/{token}
    BS-->>DM: { code, url, slot IST label }
    DM->>DM: format HANDOFF prompt (read code + URL)
```





### Waitlist pipeline (no matching slots)

```
waitlist.createHold(preference) → notes.append(waitlist) → email.create_draft(waitlist) → handoff message
```

---



## 9. Calendar & Availability Architecture



### Mock Calendar Service


| Method                                   | Behavior                                                     |
| ---------------------------------------- | ------------------------------------------------------------ |
| `getAvailableSlots(preference, limit=2)` | Return best 2 IST slots near preference                      |
| `getAvailabilityWindows()`               | Return general advisor windows for check-availability intent |
| `createHold(slot, title, status)`        | Create tentative or waitlist hold                            |
| `updateHold(eventId, newSlot)`           | Reschedule path                                              |
| `releaseHold(eventId)`                   | Cancel path                                                  |


**Mock data requirements:**

- Plausible IST business-hour slots
- Configurable empty result set for waitlist testing
- Deterministic seed option for demos



### Slot Selection Logic

```
1. Parse caller preference (date range, morning/afternoon/evening)
2. Query mock calendar filtered by IST
3. Rank by proximity to preference
4. Return top 2; if count = 0 → trigger WAITLIST state
```

---



## 10. Secure Link Handoff Architecture

PII boundary: the voice agent **never** stores contact details.

```mermaid
flowchart LR
    Confirm[Booking Confirmed] --> Code[Booking Code]
    Code --> Token[Signed Token]
    Token --> URL["https://portal/complete/{token}"]
    URL --> Portal[Secure Link Portal]
    Portal --> PII[PII Form]
    PII --> CRM[Downstream CRM / Advisor Queue]
```




| Property        | Requirement                                       |
| --------------- | ------------------------------------------------- |
| Token binding   | Token maps to `bookingCode` only                  |
| Expiry          | Configurable TTL                                  |
| One-time use    | Optional for milestone                            |
| Agent knowledge | Agent knows URL pattern + code, not user identity |


---



## 11. Component Diagram (Deployment View)

```mermaid
flowchart TB
    subgraph Runtime["Agent Runtime (single deployable)"]
        API[Voice Session API]
        Core[Agent Core]
        Domain[Domain Services]
        MCPClient[MCP Client Hub]
    end

    subgraph MCPServers["MCP Servers (separate processes)"]
        S1[calendar-mcp]
        S2[notes-mcp]
        S3[email-mcp]
    end

    subgraph Data["Data / Mocks"]
        Mock[(Mock Calendar JSON / DB)]
        Doc[(Doc Store)]
        Drafts[(Draft Store)]
    end

    API --> Core --> Domain --> MCPClient
    MCPClient --> S1 --> Mock
    MCPClient --> S2 --> Doc
    MCPClient --> S3 --> Drafts
```



**Suggested module layout (repository):**

```
voice-agent/
├── client/                 # STT/TTS adapters, telephony webhook
├── agent/
│   ├── session/            # Session manager
│   ├── dialogue/           # Dialogue manager
│   ├── intents/            # Router + per-intent handlers
│   ├── states/             # State machine definitions
│   ├── compliance/         # PII, advice, disclaimer guards
│   └── prompts/            # LLM system + state prompts
├── domain/
│   ├── booking/            # Booking service, code generator
│   ├── calendar/           # Mock calendar service
│   ├── waitlist/
│   ├── secure-link/
│   └── content/              # Preparation + educational links
├── mcp/
│   ├── client/             # MCP hub
│   ├── calendar-adapter/
│   ├── notes-adapter/
│   └── email-adapter/
├── mcp-servers/            # Optional standalone MCP servers
│   ├── calendar/
│   ├── notes/
│   └── email/
└── config/                 # IST timezone, URLs, mock fixtures
```

---



## 12. Key Interfaces



### Calendar Adapter

```typescript
interface CalendarAdapter {
  createTentativeHold(input: {
    title: string;       // "Advisor Q&A — {Topic} — {Code}"
    slot: Slot;
    bookingCode: string;
  }): Promise<{ eventId: string }>;

  createWaitlistHold(input: {
    preference: TimePreference;
    bookingCode: string;
  }): Promise<{ eventId: string }>;

  updateHold(eventId: string, slot: Slot): Promise<void>;
  releaseHold(eventId: string): Promise<void>;
  getAvailableSlots(preference: TimePreference, limit: number): Promise<Slot[]>;
  getAvailabilityWindows(): Promise<AvailabilityWindow[]>;
}
```



### Notes Adapter

```typescript
interface NotesAdapter {
  appendPreBooking(entry: {
    date: string;
    topic: ConsultationTopic;
    slot: string;
    code: string;
    status: "tentative" | "waitlist" | "cancelled";
  }): Promise<void>;

  updatePreBooking(code: string, patch: Partial<BookingRecord>): Promise<void>;
}
```



### Email Adapter

```typescript
interface EmailAdapter {
  createAdvisorDraft(input: {
    bookingCode: string;
    topic: ConsultationTopic;
    slot: string;
    type: "new_booking" | "reschedule" | "cancel" | "waitlist";
  }): Promise<{ draftId: string }>;
}
```

---



## 13. Cross-Cutting Concerns


| Concern           | Approach                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------ |
| **Logging**       | Structured logs per session; log booking code + MCP op IDs; never log PII                  |
| **Observability** | Metrics: intent distribution, slot offer accept rate, waitlist rate, MCP failure rate      |
| **Errors**        | User-friendly voice fallback; retry MCP; avoid reading code until core writes succeed      |
| **Config**        | IST timezone, secure link base URL, mock calendar fixtures, educational links              |
| **Testing**       | Unit: state transitions, compliance guards; integration: MCP adapters; E2E: full book flow |


---



## 14. Architecture Decisions (ADRs Summary)


| Decision                       | Rationale                                                                 |
| ------------------------------ | ------------------------------------------------------------------------- |
| **State machine + LLM hybrid** | Deterministic compliance and tool triggers; LLM for natural language only |
| **MCP for side effects**       | Matches milestone requirement; swappable adapters for mock → production   |
| **Mock calendar**              | Enables demo and waitlist testing without external calendar deps          |
| **No PII in session store**    | Reduces compliance risk; secure portal is single PII entry point          |
| **Email draft-only**           | Human approval gate is a hard requirement                                 |
| **IST as fixed timezone**      | Problem constraint; avoids caller timezone ambiguity on voice             |


---



## 15. Out of Scope (Architecture Boundary)

- Live telephony provider integration (architecture allows plug-in)
- Production CRM / identity verification
- Auto-send email or SMS
- Real advisor calendar sync
- Authentication on voice channel
- Multi-language support (English assumed for milestone)

---



## 16. Related Documents

- `docs/openai-setup-guide.md` — OpenAI account, API key, models, billing
- `docs/context.md` — requirements, flows, constraints
- `docs/ProblemStatement.txt` — milestone brief
- `docs/low-level-architecture.md` — phase-wise implementation

