#!/usr/bin/env node
import { config as loadDotenv } from "dotenv";
import { loadConfig } from "@voice-agent/config";
import {
  getAuthenticatedClient,
  GoogleCalendarService,
  GoogleDocsService,
  GoogleGmailService,
  tokensExist,
} from "@voice-agent/google-auth";

loadDotenv();

const config = loadConfig();

if (config.useMockGoogle) {
  console.error(
    "USE_MOCK_GOOGLE is true. Set USE_MOCK_GOOGLE=false in .env to test real Google APIs.",
  );
  process.exit(1);
}

if (!tokensExist(config.google.tokenPath)) {
  console.error(
    `Missing ${config.google.tokenPath}. Run: pnpm google:auth`,
  );
  process.exit(1);
}

console.log("Testing Google Calendar, Docs, and Gmail draft APIs...\n");

const auth = await getAuthenticatedClient(config.google);
const calendar = new GoogleCalendarService(auth, config.google.calendarId);
const docs = new GoogleDocsService(auth);
const gmail = new GoogleGmailService(auth);

const summaries = await calendar.listUpcoming(3);
console.log("Calendar:", summaries.length > 0 ? summaries.join(" | ") : "OK (no upcoming events)");

const testLine = JSON.stringify({
  action: "google_smoke_test",
  ts: new Date().toISOString(),
});
await docs.appendLine(config.google.preBookingsDocId, testLine);
console.log("Docs: appended smoke-test line to pre-bookings doc");

const draft = await gmail.createDraft({
  to: config.advisorEmail,
  subject: "Voice Agent Google Smoke Test",
  body: "This draft was created by pnpm test:google and was not sent.",
});
console.log("Gmail: draft created:", draft.draftId);

console.log("\nAll Google integration tests passed.");
