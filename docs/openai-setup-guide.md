# OpenAI Setup Guide — Step by Step

This guide walks you through **everything** needed to use **OpenAI all-in-one** for the Advisor Appointment Scheduler MVP:

| Layer | OpenAI product | Model ID |
|-------|----------------|----------|
| **LLM** (understanding + phrasing) | Chat Completions API | `gpt-4o-mini` |
| **STT** (mic → text) | Audio Transcriptions API | `gpt-4o-mini-transcribe` |
| **TTS** (text → speech) | Audio Speech API | `tts-1` |

You need **one OpenAI account**, **one API key**, and **pay-as-you-go billing**. You do **not** need ChatGPT Plus (that is a separate consumer subscription).

**Estimated total cost for this portfolio demo:** ~$5–15 for the entire build (100+ test runs).

---

## Before you start — what you are (and aren’t) buying

| Product | Needed? | What it is |
|---------|---------|------------|
| **OpenAI API** (platform.openai.com) | **Yes** | Developer API — pay per use |
| **ChatGPT Plus** ($20/mo) | **No** | Chat website subscription — not used by this project |
| **OpenAI account** | **Yes** | Free to create |

This project calls the **API** from your code. ChatGPT Plus does not include API credits.

---

## Step 1 — Create an OpenAI account

1. Go to [https://platform.openai.com/signup](https://platform.openai.com/signup)
2. Sign up with email, Google, or Microsoft.
3. Verify your email if prompted.
4. You land on the **OpenAI Platform** dashboard (not chat.openai.com).

---

## Step 2 — Set up billing (required for API)

The API is **pay-as-you-go**. New accounts may receive a small free credit; for reliable access, add a payment method.

1. Open [https://platform.openai.com/settings/organization/billing/overview](https://platform.openai.com/settings/organization/billing/overview)
2. Click **Add payment method** and enter card details.
3. (Recommended) Set a **monthly budget cap**:
   - Go to **Settings → Limits** or **Billing → Usage limits**
   - Set **Hard limit** to **$20/month** (more than enough for this MVP)
   - Enable email alerts at **$5** and **$10**

You will only be charged for what you use. For a solo portfolio demo, usage is typically **under $15 total**.

---

## Step 3 — Create an API key

1. Go to [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Click **Create new secret key**
3. Name it: `voice-agent-mvp-dev`
4. Copy the key immediately — it starts with `sk-proj-...` or `sk-...`
5. Store it somewhere safe (password manager). **You cannot view it again.**

**Security rules:**

- Never commit the key to Git
- Never paste it in Discord, screenshots, or public repos
- Add `.env` to `.gitignore` (we will do this in Phase 0)

---

## Step 4 — Choose the right models (products)

You do **not** pick models anywhere on the OpenAI website. There is **no dashboard setting** for “default model.” You only **decide which names to use**, then put them in **your code** and **`.env`**.

### Where you mention model names

| When | Where | Example |
|------|--------|---------|
| **Right now (smoke test)** | Step 5 test script — `model:` field in each API call | `model: "gpt-4o-mini"` |
| **This project (config)** | `.env` file (Step 6) | `OPENAI_LLM_MODEL=gpt-4o-mini` |
| **Later (app code)** | Our TypeScript clients (Phase 4 / 8) | reads from `.env` automatically |

**You do not type model names into the OpenAI dashboard.** Your API key works with all listed models; each request specifies which one.

### Models to use

#### LLM — `gpt-4o-mini`

- **Use for:** Topic extraction, time preference parsing, slot choice, natural phrasing
- **Why:** Fast, cheap, strong instruction-following, supports **Structured Outputs** (JSON)
- **Pricing (approx.):** $0.15 / 1M input tokens, $0.60 / 1M output tokens
- **Docs:** [https://platform.openai.com/docs/models/gpt-4o-mini](https://platform.openai.com/docs/models/gpt-4o-mini)

#### STT — `gpt-4o-mini-transcribe`

- **Use for:** Browser mic audio → text transcript per turn
- **Why:** Cheaper than legacy Whisper (~$0.003/min vs $0.006/min)
- **Alternative:** `whisper-1` (same API endpoint, older model)
- **API endpoint:** `POST /v1/audio/transcriptions`
- **Docs:** [https://platform.openai.com/docs/guides/speech-to-text](https://platform.openai.com/docs/guides/speech-to-text)

#### TTS — `tts-1`

- **Use for:** Agent spoken responses, booking code readout
- **Why:** Simple, low latency, ~$15 / 1M characters (~$0.015/min of speech)
- **Recommended voice:** `nova` or `shimmer` (clear, neutral English)
- **Alternative:** `gpt-4o-mini-tts` if you want steerable prosody (e.g., “speak slowly and clearly for codes”)
- **API endpoint:** `POST /v1/audio/speech`
- **Docs:** [https://platform.openai.com/docs/guides/text-to-speech](https://platform.openai.com/docs/guides/text-to-speech)

### What NOT to use for this MVP

| Model / product | Why skip |
|-----------------|----------|
| `gpt-4o` / `gpt-4.1` | Overkill and 10–20× more expensive |
| Realtime API (`gpt-4o-realtime`) | Different architecture (speech-to-speech); we use STT → FSM → TTS |
| ChatGPT custom GPTs | Not callable from your code |
| DALL·E, embeddings | Not needed |

---

## Step 5 — Verify your key works (3 quick tests)

Install the official SDK once Node is set up (Phase 0):

```bash
npm install openai
```

Create a temporary file `scripts/test-openai.mjs` (delete after testing):

```javascript
import OpenAI from "openai";
import fs from "fs";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// 1) LLM test
const chat = await openai.chat.completions.create({
  model: "gpt-4o-mini",
  messages: [{ role: "user", content: "Reply with exactly: API OK" }],
});
console.log("LLM:", chat.choices[0].message.content);

// 2) TTS test — writes speech.mp3
const speech = await openai.audio.speech.create({
  model: "tts-1",
  voice: "nova",
  input: "Your booking code is N L dash A 7 4 2.",
});
const buf = Buffer.from(await speech.arrayBuffer());
fs.writeFileSync("speech.mp3", buf);
console.log("TTS: wrote speech.mp3");

// 3) STT test — re-use speech.mp3
const transcript = await openai.audio.transcriptions.create({
  model: "gpt-4o-mini-transcribe",
  file: fs.createReadStream("speech.mp3"),
});
console.log("STT:", transcript.text);
```

Run:

```bash
# Windows PowerShell
$env:OPENAI_API_KEY="sk-your-key-here"
node scripts/test-openai.mjs
```

**Expected output:**

```
LLM: API OK
TTS: wrote speech.mp3
STT: Your booking code is NL-A742.   (approximate)
```

If all three pass, your account, billing, and model access are working.

---

## Step 6 — Add credentials to the project

When Phase 0 scaffold exists, create `.env` in the project root (never commit this file):

```bash
# OpenAI (required from Phase 4 onward; Phase 8 for voice)
OPENAI_API_KEY=sk-your-key-here

# Models — defaults for this project
OPENAI_LLM_MODEL=gpt-4o-mini
OPENAI_STT_MODEL=gpt-4o-mini-transcribe
OPENAI_TTS_MODEL=tts-1
OPENAI_TTS_VOICE=nova

# Use mock adapters in CI/tests (no API calls)
USE_MOCK_OPENAI=true
```

Copy from `.env.example` when available. **Only set `USE_MOCK_OPENAI=false` when running the real voice demo locally.**

---

## Step 7 — How each phase uses OpenAI

| Phase | OpenAI used? | What happens |
|-------|--------------|--------------|
| **0–3** | No | Text CLI, keyword parsing, compliance guards |
| **4** | **LLM only** | `gpt-4o-mini` extracts topic, time, slot choice |
| **5–6** | No | MCP orchestration (local files) |
| **7** | LLM (optional) | Reschedule/cancel code extraction |
| **8** | **LLM + STT + TTS** | Full browser voice demo |

You can build and test Phases 0–3 and 5–6 **without spending anything** on OpenAI.

---

## Step 8 — Monitor usage and cost

1. **Usage dashboard:** [https://platform.openai.com/usage](https://platform.openai.com/usage)
2. Check daily during active development.
3. Typical per demo conversation (~5 min, ~10 turns):
   - LLM: &lt; $0.01
   - STT: ~$0.015
   - TTS: ~$0.05–0.08
   - **Total per run: ~$0.05–0.10**

100 runs ≈ **$5–10**.

---

## Step 9 — Architecture placement

```
Browser mic
    → OpenAI STT (gpt-4o-mini-transcribe)
    → Your Dialogue Manager + FSM + Compliance Guard
    → OpenAI LLM (gpt-4o-mini)     ← only for NLU/phrasing, not flow control
    → Compliance Guard
    → OpenAI TTS (tts-1)
    → Browser speaker

On CONFIRM:
    → MCP Calendar / Notes / Email (local, free)
```

The **state machine** still owns the flow. OpenAI does not replace it.

---

## Step 10 — Troubleshooting

| Error | Fix |
|-------|-----|
| `401 Incorrect API key` | Key wrong or revoked; create a new key |
| `429 Rate limit exceeded` | Wait 60s; upgrade tier or reduce test frequency |
| `insufficient_quota` | Add billing / payment method |
| `model_not_found` | Check model name spelling; ensure account has API access |
| STT returns empty | Audio too short; use WAV/WebM ≥ 1s; check mic permissions |
| TTS garbles booking code | Pre-format: `"N L dash A 7 4 2"` before sending to TTS |

---

## Checklist — you are ready when

- [ ] OpenAI Platform account created
- [ ] Payment method added
- [ ] Monthly budget cap set ($20 recommended)
- [ ] API key created and stored securely
- [ ] LLM test passed (`API OK`)
- [ ] TTS test passed (`speech.mp3` plays)
- [ ] STT test passed (transcript returned)
- [ ] `.env` configured with `OPENAI_API_KEY`
- [ ] `.env` listed in `.gitignore`

---

## Step 11 — Run the Phase 8 voice demo

With `USE_MOCK_OPENAI=true` (default), the demo uses mock STT/TTS and costs nothing:

```bash
pnpm demo
```

Open [http://localhost:3000](http://localhost:3000) for the browser UI. Use **Start session** then **Send text turn** to walk through the flow.

For real voice (mic → OpenAI STT → agent → OpenAI TTS):

1. Set in `.env`:
   ```
   USE_MOCK_OPENAI=false
   OPENAI_API_KEY=sk-...
   ```
2. Rebuild and start:
   ```bash
   pnpm build
   pnpm demo
   ```
3. Click **Record & send voice** after starting a session.

### Demo HTTP API

| Endpoint | Purpose |
|----------|---------|
| `POST /sessions` | Start session → `{ sessionId, greeting, audioBase64 }` |
| `POST /sessions/:id/turns` | Text turn → `{ agentText, state, audioBase64 }` |
| `POST /sessions/:id/audio-turns` | Voice turn (base64 audio or `userText` for mock) |
| `GET /sessions/:id` | Session snapshot (no PII) |
| `GET /health` | Health + metrics snapshot |

### CI / E2E (no API spend)

```bash
pnpm test        # unit + integration + e2e (mock LLM, STT, TTS)
pnpm test:e2e    # e2e scenarios only
```

---

## Related documents

- `docs/low-level-architecture.md` — Phase 4 (LLM) and Phase 8 (voice) implementation
- `docs/architecture.md` — OpenAI in client and agent layers
- `docs/context.md` — MVP technology decisions
