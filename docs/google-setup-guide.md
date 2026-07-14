# Google OAuth Setup Guide — Step by Step

This guide walks you through connecting the Advisor Appointment Scheduler to **your personal Google account** for Phase 5+ side effects:

| Layer | Google product | What the agent does |
|-------|----------------|---------------------|
| **Calendar** | Google Calendar API | Read free/busy, create tentative holds on confirm |
| **Notes** | Google Docs API | Append rows to your **Advisor Pre-Bookings** doc |
| **Email** | Gmail API | Create **drafts** only — no auto-send |

You need **one Google account**, **one Google Cloud project**, and **OAuth 2.0 credentials**. There is **no per-request charge** for normal personal/demo usage of these APIs.

**Prerequisite:** Complete `docs/openai-setup-guide.md` if you are also using real OpenAI (`USE_MOCK_OPENAI=false`).

---

## Before you start — what you are (and aren’t) setting up

| Item | Needed? | What it is |
|------|---------|------------|
| **Personal Gmail / Google account** | **Yes** | Calendar, Docs, and Gmail drafts live under this account |
| **Google Cloud project** | **Yes** | Container for APIs + OAuth credentials (free) |
| **Google Workspace admin** | **No** | Only required for company domain-wide delegation (not this guide) |
| **Google Cloud billing** | **No** | Calendar, Docs, and Gmail APIs are free at MVP scale |

Auth model: **OAuth 2.0 user consent** — you sign in once in the browser; the app stores a refresh token locally in `.google-tokens.json`.

---

## Step 1 — Confirm your Google Doc

The agent appends pre-booking entries to a Google Doc you own.

1. Open your doc in the browser.
2. Copy the **Document ID** from the URL:

```
https://docs.google.com/document/d/1nBLT61axQo5s3IAZEv9dDEf_E2BvfsFC91wkzIaaIXQ/edit
                                      └────────────────── Doc ID ──────────────────┘
```

3. Put it in `.env`:

```bash
GOOGLE_PREBOOKINGS_DOC_ID=1nBLT61axQo5s3IAZEv9dDEf_E2BvfsFC91wkzIaaIXQ
```

The signed-in Google account must have **edit access** to this document.

---

## Step 2 — Create a Google Cloud project

1. Go to [https://console.cloud.google.com/](https://console.cloud.google.com/)
2. Sign in with the **same Google account** you want the agent to use.
3. Open the project picker (top bar) → **New Project**
4. Name it: `voice-agent-mvp-dev`
5. Click **Create**, then select that project in the picker.

---

## Step 3 — Enable required APIs

In the Cloud Console, go to **APIs & Services → Library** and enable each API:

| API | Search name | Used for |
|-----|-------------|----------|
| Google Calendar API | `Google Calendar API` | Slot availability + tentative holds |
| Google Docs API | `Google Docs API` | Append pre-booking rows |
| Gmail API | `Gmail API` | Create email drafts |

For each API: open it → click **Enable**.

Direct links (replace nothing — pick your project first):

- [Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com)
- [Docs API](https://console.cloud.google.com/apis/library/docs.googleapis.com)
- [Gmail API](https://console.cloud.google.com/apis/library/gmail.googleapis.com)

---

## Step 4 — Configure the OAuth consent screen

Google shows **two possible UIs**. Use whichever matches your console.

### UI A — New **Google Auth Platform** (your screenshot)

Left sidebar: **Overview · Branding · Audience · Clients · Data Access · …**

1. **Branding** — set app name (`Advisor Voice Agent (Dev)`) and support email if prompted.
2. **Audience** — choose **External**, then add **your Gmail** as a test user (required while app is in Testing).
3. **Data Access** ← **this is where Scopes live**
   - Click **Add or Remove Scopes**
   - Add these three (search or paste the scope URL):

| Scope | URL |
|-------|-----|
| See, edit, share, and permanently delete calendars | `https://www.googleapis.com/auth/calendar` |
| See, edit, create, and delete your Google Docs documents | `https://www.googleapis.com/auth/documents` |
| Manage drafts and send email | `https://www.googleapis.com/auth/gmail.compose` |

   - Click **Update** / **Save**

> **Note:** We only call `drafts.create` in code — never `messages.send`. `gmail.compose` is the minimal Gmail scope that includes draft creation.

4. Skip **Overview** for now — it stays empty until you create an OAuth client in Step 5.

Direct link — replace `YOUR_PROJECT_ID` with your project ID from the Cloud Console top bar (e.g. `voice-agent-mvp-dev-501005`):

- [Google Auth Platform → Data Access](https://console.cloud.google.com/auth/scopes?project=YOUR_PROJECT_ID)

Example for this repo’s dev project:

- [https://console.cloud.google.com/auth/scopes?project=voice-agent-mvp-dev-501005](https://console.cloud.google.com/auth/scopes?project=voice-agent-mvp-dev-501005)

### UI B — Classic **APIs & Services → OAuth consent screen** wizard

1. Go to **APIs & Services → OAuth consent screen**
2. User type: **External** (correct for a personal Gmail account)
3. Click **Create**
4. Fill in required fields:
   - **App name:** `Advisor Voice Agent (Dev)`
   - **User support email:** your email
   - **Developer contact email:** your email
5. Click **Save and Continue**
6. **Scopes** → **Add or Remove Scopes** → add the same three scopes from the table above
7. Click **Update** → **Save and Continue**
8. **Test users** → **Add users** → add **your Gmail address**
9. Click **Save and Continue** → **Back to Dashboard**

While the app is in **Testing** mode, only emails listed as test users can complete OAuth.

---

## Step 5 — Create OAuth client credentials

### UI A — Google Auth Platform

1. Left sidebar → **Clients**
2. Click **Create client** (or **+ Create OAuth client**)
3. Application type: **Web application**
4. Name: `voice-agent-local-dev`
5. **Authorized redirect URIs** → **Add URI**:

```
http://localhost:3000/oauth/callback
```

6. Click **Create** and copy **Client ID** + **Client secret**

### UI B — Classic Credentials page

1. Go to **APIs & Services → Credentials**
2. Click **Create Credentials → OAuth client ID**
3. Application type: **Web application**
4. Name: `voice-agent-local-dev`
5. **Authorized redirect URIs** → **Add URI**:

```
http://localhost:3000/oauth/callback
```

This must match `GOOGLE_REDIRECT_URI` in `.env` exactly.

6. Click **Create**
7. Copy:
   - **Client ID** → ends in `.apps.googleusercontent.com`
   - **Client secret**

**Security rules:**

- Never commit client secret or tokens to Git
- `.env` and `.google-tokens.json` are gitignored
- Do not share screenshots of the Credentials page

---

## Step 6 — Add credentials to `.env`

Copy from `.env.example` and fill in:

```bash
# Google OAuth (Phase 5+) — see docs/google-setup-guide.md
GOOGLE_CLIENT_ID=123456789-xxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-secret-here
GOOGLE_REDIRECT_URI=http://localhost:3000/oauth/callback
GOOGLE_CALENDAR_ID=primary
GOOGLE_PREBOOKINGS_DOC_ID=1nBLT61axQo5s3IAZEv9dDEf_E2BvfsFC91wkzIaaIXQ
GOOGLE_TOKEN_PATH=.google-tokens.json

# true = mock/file stores in CI; false = real Google Calendar, Docs, Gmail drafts
USE_MOCK_GOOGLE=false
```

| Variable | Meaning |
|----------|---------|
| `GOOGLE_CALENDAR_ID` | `primary` = your main calendar; or paste a specific calendar ID |
| `GOOGLE_PREBOOKINGS_DOC_ID` | Target Google Doc for append-only booking log |
| `GOOGLE_TOKEN_PATH` | Where refresh + access tokens are stored after `google:auth` |
| `USE_MOCK_GOOGLE` | `false` only when you want real Google writes locally |

Keep `USE_MOCK_GOOGLE=true` in CI and for unit tests (no Google calls, no credentials required).

---

## Step 7 — Run one-time OAuth (`google:auth`)

```bash
pnpm google:auth
```

**What it does:**

1. Reads `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` from `.env`
2. Starts a short-lived local server on port `3000`
3. Opens your browser to Google’s sign-in page
4. You approve the requested scopes
5. Google redirects to `http://localhost:3000/oauth/callback?code=...`
6. The script exchanges the code for tokens and writes `.google-tokens.json`

**Expected output (approximate):**

```
◇ loaded .env
Opening browser for Google sign-in...
Waiting for OAuth callback on http://localhost:3000/oauth/callback
✓ Tokens saved to .google-tokens.json
✓ Signed in as: you@gmail.com
✓ Calendar: primary
✓ Pre-bookings doc: 1nBLT61axQo5s3IAZEv9dDEf_E2BvfsFC91wkzIaaIXQ
Google OAuth setup complete.
```

**Re-run `pnpm google:auth` if:**

- You revoke app access in [Google Account → Security → Third-party access](https://myaccount.google.com/permissions)
- You delete `.google-tokens.json`
- Tokens expire and refresh fails

---

## Step 8 — Verify Google access

```bash
pnpm test:google
```

This smoke test will:

1. Load tokens from `.google-tokens.json`
2. **Calendar** — list next free/busy window or create a short test event (then delete it)
3. **Docs** — append a one-line test entry to your pre-bookings doc (or a dry-run mode)
4. **Gmail** — create a draft in your Drafts folder (not sent)

**Expected output:**

```
Calendar: OK (primary)
Docs: OK (appended test line)
Gmail: OK (draft created, id=...)
All Google integration tests passed.
```

---

## Step 9 — How each phase uses Google

| Phase | Google used? | What happens |
|-------|--------------|--------------|
| **0–4** | No | Text CLI, FSM, OpenAI LLM optional |
| **5** | **Yes (when `USE_MOCK_GOOGLE=false`)** | MCP servers call Calendar, Docs, Gmail APIs |
| **6** | **Yes** | On CONFIRM → calendar hold + doc append + email draft |
| **7–8** | **Yes** | Reschedule/cancel update calendar + doc; voice demo unchanged for Google |

With `USE_MOCK_GOOGLE=true` (default in tests), Phase 5–6 use local mocks — same as the original milestone design.

---

## Step 10 — Architecture placement

```
On CONFIRM (USE_MOCK_GOOGLE=false):
    Dialogue Manager + FSM
        → Booking Orchestrator
        → MCP Hub
            → calendar-mcp  → Google Calendar API (tentative event)
            → notes-mcp     → Google Docs API (append to pre-bookings doc)
            → email-mcp     → Gmail API (drafts.create only)
```

The **state machine** still owns the flow. Google APIs are side effects only — they do not replace the FSM or compliance guard.

---

## Step 11 — Troubleshooting

| Error | Fix |
|-------|-----|
| `access_denied` during sign-in | Add your Gmail as a **Test user** on the OAuth consent screen |
| `redirect_uri_mismatch` | `GOOGLE_REDIRECT_URI` must exactly match an **Authorized redirect URI** in Credentials |
| `invalid_client` | Wrong client ID or secret; recreate credentials |
| `GOOGLE_CLIENT_ID is required when USE_MOCK_GOOGLE is false` | Fill in `.env` or set `USE_MOCK_GOOGLE=true` for local dev without Google |
| `GOOGLE_PREBOOKINGS_DOC_ID is required` | Set doc ID in `.env` (Step 1) |
| Docs append fails with `403` | Sign in with the Google account that **owns or can edit** the doc |
| Calendar event on wrong calendar | Set `GOOGLE_CALENDAR_ID` to the calendar ID from Calendar → Settings |
| `Token has been expired or revoked` | Delete `.google-tokens.json` and run `pnpm google:auth` again |
| Port 3000 in use | Stop the other process or change `GOOGLE_REDIRECT_URI` + Credentials URI together |

---

## Security checklist

- [ ] OAuth app in **Testing** mode until you are ready to publish
- [ ] Only your email listed as a **test user**
- [ ] `.env` not committed (in `.gitignore`)
- [ ] `.google-tokens.json` not committed (in `.gitignore`)
- [ ] Gmail scope is **compose/drafts only** — no `gmail.send` in the app
- [ ] Revoke access at [myaccount.google.com/permissions](https://myaccount.google.com/permissions) when done with the project

---

## Checklist — you are ready when

- [ ] Google Cloud project created
- [ ] Calendar, Docs, and Gmail APIs enabled
- [ ] OAuth consent screen configured (External, Testing, test user added)
- [ ] Web OAuth client created with redirect `http://localhost:3000/oauth/callback`
- [ ] `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`
- [ ] `GOOGLE_PREBOOKINGS_DOC_ID` set to your doc
- [ ] `USE_MOCK_GOOGLE=false` for real Google demo
- [ ] `pnpm google:auth` completed
- [ ] `pnpm test:google` passed

---

## Related documents

- `docs/openai-setup-guide.md` — OpenAI API key and models (Phase 4 / 8)
- `docs/low-level-architecture.md` — Phase 5 MCP servers and Phase 6 orchestration
- `docs/architecture.md` — MCP integration layer overview
- `docs/context.md` — MVP requirements and compliance constraints
