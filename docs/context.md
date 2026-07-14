# Voice Agent: Advisor Appointment Scheduler — Project Context

## Overview

**Voice Agent: Advisor Appointment Scheduler** is a compliant, pre-booking voice assistant designed to help users quickly secure a **tentative** appointment slot with a human advisor. The agent operates as the first touchpoint in a multi-step booking workflow: it gathers consultation intent and scheduling preferences on the call, confirms a slot, and orchestrates downstream actions (calendar hold, internal notes, email draft) via MCP integrations.

The caller receives a **unique booking code** and a **secure link** to complete personal details **after** the call. No personally identifiable information (PII) is collected during the voice interaction.

This milestone prioritizes **practical voice UX**, **safe intent handling**, and **real-world AI system orchestration** over conversational polish alone.

---

## Problem Statement Summary

Build a voice agent that:

1. Books a **tentative** advisor slot.
2. Collects **consultation topic** and **time preference**.
3. Offers **two available slots** from a mock calendar.
4. On confirmation, generates a booking code and triggers MCP actions:
   - Calendar hold
   - Notes/document entry
   - Approval-gated email draft
5. Reads the booking code aloud and provides a secure URL for the caller to finish details offline.

---

## Who This Helps

| Stakeholder | Need |
|-------------|------|
| **End users** | Fast, low-friction way to schedule a human consultation without sharing sensitive data on a voice call |
| **Product managers** | A compliant pre-booking funnel that scales advisor scheduling |
| **Support / operations** | Structured pre-booking records, calendar holds, and draft communications for advisor follow-up |

---

## Core Capabilities

### Supported Intents (5)

The agent must recognize and handle these intents:

| Intent | Description |
|--------|-------------|
| **Book new** | Primary flow: topic → time preference → slot offer → confirm → orchestration |
| **Reschedule** | Change an existing tentative booking (by booking code or context) |
| **Cancel** | Cancel a tentative booking |
| **What to prepare** | Provide guidance on documents/information to bring to the consultation |
| **Check availability windows** | Surface general availability without completing a full booking |

All intents must respect compliance constraints (no PII, no investment advice).

---

## Consultation Topics

The agent confirms the consultation topic from a fixed set:

1. **KYC / Onboarding**
2. **SIP / Mandates**
3. **Statements / Tax Docs**
4. **Withdrawals & Timelines**
5. **Account Changes / Nominee**

These topics drive calendar titles, notes entries, and email draft content.

---

## Primary Conversation Flow (Book New)

```
Greet
  → Disclaimer ("informational, not investment advice")
  → Confirm consultation topic (from fixed list)
  → Collect day/time preference
  → Offer two slots (mock calendar)
  → On confirm:
       1. Generate booking code (e.g., NL-A742)
       2. MCP Calendar: create tentative hold
       3. MCP Notes/Doc: append entry to "Advisor Pre-Bookings"
       4. MCP Email Draft: prepare advisor email (approval-gated)
       5. Read booking code + provide secure URL for contact details
```

### Flow Details

#### 1. Greeting
- Open with a clear, concise welcome.
- Set expectations: this is a **pre-booking** assistant, not a full account service channel.

#### 2. Disclaimer
- Mandatory early in the call.
- Must state that the interaction is **informational** and **not investment advice**.
- Enforce before proceeding with booking logic.

#### 3. Topic Confirmation
- Present or confirm one of the five consultation topics.
- Use clarifying questions if the caller’s request is ambiguous.

#### 4. Day / Time Preference
- Collect preferred day and time window.
- All times must be communicated in **IST (Indian Standard Time)**.
- Repeat date and time explicitly on confirmation.

#### 5. Slot Offering
- Query a **mock calendar** for availability.
- Offer exactly **two slots** that best match the caller’s preference.
- If neither is acceptable, allow re-preference or alternate handling (see waitlist below).

#### 6. Confirmation & Orchestration
On caller confirmation:

| Step | Action | Details |
|------|--------|---------|
| Booking code | Generate unique code | Format example: `NL-A742` |
| Calendar (MCP) | Create tentative hold | Title: `Advisor Q&A — {Topic} — {Code}` |
| Notes (MCP) | Append to document | Target: **"Advisor Pre-Bookings"** — fields: date, topic, slot, code |
| Email (MCP) | Draft advisor notification | Approval-gated; includes booking details |
| Caller handoff | Verbal + link | Read code aloud; provide secure URL for contact details (outside call) |

---

## MCP Integrations

The agent orchestrates three MCP-backed actions after a successful booking confirmation:

### 1. Calendar — Tentative Hold
- **Event title:** `Advisor Q&A — {Topic} — {Code}`
- **Status:** Tentative hold (not a finalized appointment)
- **Purpose:** Block advisor capacity pending completion of details via secure link

### 2. Notes / Document — Pre-Booking Log
- **Document:** `Advisor Pre-Bookings`
- **Append fields:** date, topic, slot, booking code
- **Purpose:** Internal audit trail and ops visibility

### 3. Email — Advisor Draft (Approval-Gated)
- **Recipient:** Advisor (or advisor queue)
- **Content:** Booking code, topic, slot, and relevant context
- **Gate:** Draft only — requires human approval before send
- **Purpose:** Notify advisor without auto-sending sensitive workflow emails

---

## Alternate Flow: No Matching Slots

When the mock calendar has **no slots** matching the caller’s preference:

1. Create a **waitlist hold** (calendar or equivalent internal record).
2. Draft a **waitlist email** via MCP (approval-gated).
3. Inform the caller clearly:
   - No slots matched their preference.
   - They have been added to a waitlist or equivalent next step.
   - Provide booking/waitlist reference if applicable.

---

## Compliance & Safety Constraints

These constraints are **non-negotiable** and must be enforced throughout all intents and edge cases.

### No PII on the Call
Do **not** collect during the voice session:
- Phone numbers
- Email addresses
- Account numbers
- Any other personally identifiable information

Personal/contact details are captured **only** via the secure URL after the call.

### Time Zone & Confirmation
- Always state times in **IST**.
- On confirmation, **repeat the full date and time** back to the caller.

### Investment Advice Boundary
- **Refuse** to provide investment advice.
- If asked for advice, redirect with compliant language.
- Offer **educational links** where appropriate (not personalized recommendations).

### Disclaimers
- Disclaimer must appear early in the primary booking flow.
- Reinforce informational-only nature when callers push for advice.

---

## Booking Code

- **Format example:** `NL-A742`
- **Requirements:**
  - Unique per booking
  - Readable aloud (avoid ambiguous characters if possible)
  - Referenced in calendar title, notes entry, and email draft
  - Provided to caller verbally and tied to secure link for follow-up

---

## Secure Link Handoff

After booking confirmation:

1. Agent **reads the booking code** clearly on the call.
2. Agent provides a **secure URL** where the caller completes contact and account details.
3. The URL is the designated channel for PII — **not** the voice agent.

---

## Reschedule, Cancel, and Informational Intents

### Reschedule
- Identify existing booking (likely via booking code).
- Offer new slot options from mock calendar.
- Update calendar hold, notes, and draft notification email via MCP.

### Cancel
- Confirm cancellation intent.
- Release calendar hold.
- Update notes/document status.
- Optionally draft cancellation notification (approval-gated).

### What to Prepare
- Topic-aware guidance on documents and information to bring.
- No account-specific advice; general educational preparation only.

### Check Availability Windows
- Surface general availability from mock calendar.
- Does not require completing a full booking.
- Must not collect PII.

---

## Mock Calendar

For this milestone, calendar availability is **mocked** (not connected to a live production calendar). The mock should:

- Return plausible advisor slots in IST
- Support “no match” scenarios for waitlist testing
- Be deterministic enough for development and demo repeatability

---

## System Architecture (Conceptual)

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Voice Client   │────▶│   Voice Agent    │────▶│  Intent Router  │
│  (STT / TTS)    │◀────│   (LLM + logic)  │◀────│  (5 intents)    │
└─────────────────┘     └────────┬─────────┘     └─────────────────┘
                                 │
                    ┌────────────┼────────────┐
                    ▼            ▼            ▼
              ┌──────────┐ ┌──────────┐ ┌──────────┐
              │ Calendar │ │  Notes   │ │  Email   │
              │   MCP    │ │   MCP    │ │   MCP    │
              └──────────┘ └──────────┘ └──────────┘
                                 │
                                 ▼
                    ┌────────────────────────┐
                    │  Secure Link Portal  │
                    │  (PII capture)       │
                    └────────────────────────┘
```

---

## Success Criteria for This Milestone

| Area | Criterion |
|------|-----------|
| **Voice UX** | Clear, guided flow; minimal confusion at topic and slot selection |
| **Intent handling** | All 5 intents routed correctly with safe fallbacks |
| **Compliance** | No PII collected; disclaimer enforced; no investment advice |
| **Orchestration** | Calendar, notes, and email draft triggered reliably on confirm |
| **Edge cases** | Waitlist path works when no slots match |
| **Handoff** | Booking code spoken clearly; secure URL provided |

---

## Out of Scope (Implied)

- Live production calendar integration (mock only for this milestone)
- Collecting PII on the voice channel
- Sending emails without approval gate
- Providing personalized investment recommendations
- Full account servicing or authentication on the call

---

## Glossary

| Term | Definition |
|------|------------|
| **Tentative hold** | A provisional calendar block pending completion of details via secure link |
| **Booking code** | Unique reference (e.g., NL-A742) tying together calendar, notes, and follow-up |
| **MCP** | Model Context Protocol — integration layer for calendar, notes, and email tools |
| **PII** | Personally Identifiable Information (phone, email, account numbers, etc.) |
| **IST** | Indian Standard Time — required time zone for all scheduling communication |
| **Approval-gated email** | Email created as draft; human must approve before sending |

---

## Technology Decisions (MVP)

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **AI provider** | OpenAI all-in-one | One API key for LLM + STT + TTS; ~$5–15 total demo cost |
| **LLM model** | `gpt-4o-mini` | Fast, cheap, strong structured extraction |
| **STT model** | `gpt-4o-mini-transcribe` | ~$0.003/min; browser mic → text |
| **TTS model** | `tts-1` (voice `nova`) | Clear speech for booking codes |
| **Voice transport** | Browser mic/speaker | No telephony cost; sufficient for portfolio demo |
| **Calendar** | Mock JSON fixture | Matches milestone brief; no Google Calendar API |
| **Email** | MCP draft to local file | Approval-gated; no SendGrid |

**OpenAI setup (step-by-step):** `docs/openai-setup-guide.md`

---

## Reference

Source: `docs/ProblemStatement.txt` — AI Appointment Scheduler milestone brief.

**See also:** `docs/openai-setup-guide.md`, `docs/architecture.md`, `docs/low-level-architecture.md`
